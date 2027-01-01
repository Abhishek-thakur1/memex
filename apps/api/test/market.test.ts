import { beforeEach, describe, expect, it } from 'vitest';
import type { MemeSort, MemeSummary } from '@memex/shared';
import { buildApp } from '../src/app.js';
import { pool } from '../src/db.js';
import { refreshMarket } from '../src/market.js';
import { addMeme, addTrader, as, type Trader } from './helpers.js';

const app = await buildApp();
let maker: Trader;
let fan: Trader;
beforeEach(async () => {
  [maker, fan] = await Promise.all([addTrader('maker'), addTrader('fan')]);
});

const list = async (sort: MemeSort, cursor?: string, who: Trader | null = null) => {
  const res = await as(app, who, 'GET', `/memes?sort=${sort}${cursor ? `&cursor=${cursor}` : ''}`);
  expect(res.statusCode).toBe(200);
  return res.json() as { items: MemeSummary[]; nextCursor: string | null };
};
const titles = (page: { items: MemeSummary[] }) => page.items.map((m) => m.title);

/** A trade that happened some hours ago, without going through the trade route. */
const past = (meme: string, who: Trader, shares: number, before: number, hours: number) =>
  pool.query(
    `insert into trades (meme_id, user_id, side, shares, amount, supply_before, price_after,
                         idempotency_key, created_at)
     values ($1, $2, 'buy', $3, 1, $4, $5, gen_random_uuid(), now() - $6 * interval '1 hour')`,
    [meme, who.id, shares, before, 10_000 + 10 * (before + shares), hours],
  );
const supply = (meme: string, n: number) =>
  pool.query('update memes set supply = $2 where id = $1', [meme, n]);

describe('the lists', () => {
  it('show only live memes, signed in or not', async () => {
    await addMeme(maker.id, 'Live');
    await addMeme(maker.id, 'Pending', 'pending');
    await addMeme(maker.id, 'Removed', 'removed');
    for (const sort of ['trending', 'new', 'top', 'losers'] as const) {
      expect(titles(await list(sort))).toEqual(['Live']);
      expect(titles(await list(sort, undefined, fan))).toEqual(['Live']);
    }
  });

  it('page through everything once', async () => {
    for (let i = 0; i < 45; i++) await addMeme(maker.id, `M${i}`);
    for (const sort of ['trending', 'new', 'top'] as const) {
      const seen: string[] = [];
      let cursor: string | null | undefined;
      do {
        const page = await list(sort, cursor ?? undefined);
        seen.push(...titles(page));
        cursor = page.nextCursor;
      } while (cursor);
      expect([seen.length, new Set(seen).size]).toEqual([45, 45]);
      if (sort === 'new') expect(seen[0]).toBe('M44');
    }
  });

  it('keep their order while you scroll, even if the ranking changes', async () => {
    for (let i = 0; i < 25; i++) await addMeme(maker.id, `M${i}`);
    const first = await list('trending');
    await new Promise((r) => setTimeout(r, 5)); // Versions are in milliseconds.
    await addMeme(maker.id, 'Late');
    await refreshMarket();
    const second = await list('trending', first.nextCursor ?? '');
    expect(new Set([...titles(first), ...titles(second)]).size).toBe(25);
  });

  it('refuse a made-up cursor or sort', async () => {
    for (const query of ['sort=new&cursor=junk', 'sort=top&cursor=a.b', 'sort=richest'])
      expect((await as(app, null, 'GET', `/memes?${query}`)).statusCode).toBe(400);
  });

  it('give an empty market an empty page', async () => {
    expect(await list('trending')).toEqual({ items: [], nextCursor: null });
  });

  it('work out the price, the 24 hour change and the holders', async () => {
    const [up, flat] = [await addMeme(maker.id, 'Up'), await addMeme(maker.id, 'Flat')];
    await past(up, fan, 100, 0, 30);
    await past(up, fan, 120, 100, 1);
    await supply(up, 220);
    await pool.query('insert into holdings values ($1, $2, 220, 1)', [up, fan.id]);
    await supply(flat, 50);
    await past(flat, fan, 50, 0, 48);
    const { items } = await list('top');
    expect(items).toMatchObject([
      { title: 'Up', price: 12_200, change24h: 10.9, holders: 1, supply: 220 },
      { title: 'Flat', price: 10_500, change24h: 0, holders: 0 },
    ]);
    expect(items[0]?.spark).toEqual([11_000, 11_000, 11_000, 11_000, 11_000, 11_000, 12_200]);
    expect(titles(await list('losers'))).toEqual(['Flat', 'Up']);
  });
});

describe('hype', () => {
  const hype = async () => {
    await refreshMarket();
    const { rows } = await pool.query('select title, hype from memes');
    return Object.fromEntries(rows.map((r) => [r.title, r.hype])) as Record<string, number>;
  };

  it('counts different buyers, not trades or shares', async () => {
    const [crowd, whale] = [await addMeme(maker.id, 'Crowd'), await addMeme(maker.id, 'Whale')];
    const other = await addTrader('other');
    await past(crowd, fan, 1, 0, 1);
    await past(crowd, other, 1, 1, 1);
    for (let i = 0; i < 5; i++) await past(whale, fan, 1000, i * 1000, 1);
    const scores = await hype();
    expect(scores.Crowd).toBeGreaterThan(scores.Whale ?? 0);
    expect(titles(await list('trending'))).toEqual(['Crowd', 'Whale']);
  });

  it('halves every 12 hours and ignores the creator', async () => {
    const old = await addMeme(maker.id, 'Old');
    await pool.query("update memes set created_at = now() - interval '300 days'");
    await past(old, maker, 10, 0, 1);
    expect((await hype()).Old).toBeCloseTo(0, 6);
    await past(old, fan, 10, 10, 12);
    expect((await hype()).Old).toBeCloseTo(1.5, 3);
    await pool.query('insert into meme_likes (meme_id, user_id) values ($1, $2)', [old, fan.id]);
    expect((await hype()).Old).toBeCloseTo(2.5, 3);
  });

  it('never changes a price', async () => {
    const meme = await addMeme(maker.id);
    await supply(meme, 77);
    await as(app, fan, 'PUT', `/memes/${meme}/like`);
    await refreshMarket();
    expect((await as(app, null, 'GET', `/memes/${meme}`)).json()).toMatchObject({
      price: 10_770,
      supply: 77,
    });
  });
});

describe('one meme', () => {
  it('adds your shares only for you', async () => {
    const meme = await addMeme(maker.id);
    await supply(meme, 50);
    await pool.query('insert into holdings values ($1, $2, 50, 500000)', [meme, fan.id]);
    const stake = { shares: 50, cost: 500_000, value: 512_500, profit: 12_500, profitPct: 2.5 };
    expect((await as(app, fan, 'GET', `/memes/${meme}`)).json()).toMatchObject({
      stake,
      mine: false,
    });
    expect((await as(app, maker, 'GET', `/memes/${meme}`)).json()).toMatchObject({
      stake: null,
      mine: true,
    });
    expect((await as(app, null, 'GET', `/memes/${meme}`)).json()).toMatchObject({
      stake: null,
      mine: false,
    });
  });

  it('is gone when it is not live', async () => {
    const meme = await addMeme(maker.id, 'X', 'removed');
    for (const path of [`/memes/${meme}`, `/memes/${meme}/history`, '/memes/junk']) {
      const res = await as(app, null, 'GET', path);
      expect([res.statusCode, res.json().error.code]).toEqual([404, 'MEME_UNAVAILABLE']);
    }
  });

  it('refuses a bad token instead of ignoring it, so the app knows to renew it', async () => {
    const meme = await addMeme(maker.id);
    expect((await as(app, { token: 'old' }, 'GET', `/memes/${meme}`)).statusCode).toBe(401);
  });

  it('draws its history from the trades', async () => {
    const meme = await addMeme(maker.id);
    await pool.query("update memes set created_at = now() - interval '3 days'");
    await past(meme, fan, 100, 0, 36);
    await past(meme, fan, 100, 100, 0.5);
    const prices = async (range: string) => {
      const { points } = (
        await as(app, null, 'GET', `/memes/${meme}/history?range=${range}`)
      ).json();
      const all = points.map((p: { price: number }) => p.price);
      return [all[0], all.at(-1), new Set(all).size];
    };
    expect(await prices('1h')).toEqual([11_000, 12_000, 2]);
    expect(await prices('1d')).toEqual([11_000, 12_000, 2]);
    expect(await prices('7d')).toEqual([10_000, 12_000, 3]);
    expect(await prices('all')).toEqual([10_000, 12_000, 3]);
  });
});

it('counts a like once', async () => {
  const meme = await addMeme(maker.id);
  const like = async (method: 'PUT' | 'DELETE') =>
    (await as(app, fan, method, `/memes/${meme}/like`)).json();
  expect(await like('PUT')).toEqual({ liked: true, likes: 1 });
  expect(await like('PUT')).toEqual({ liked: true, likes: 1 });
  expect((await as(app, fan, 'GET', `/memes/${meme}`)).json()).toMatchObject({ liked: true });
  expect(await like('DELETE')).toEqual({ liked: false, likes: 0 });
  expect(await like('DELETE')).toEqual({ liked: false, likes: 0 });
  expect((await as(app, null, 'PUT', `/memes/${meme}/like`)).statusCode).toBe(401);
});

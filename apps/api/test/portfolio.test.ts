import { beforeEach, describe, expect, it } from 'vitest';
import { buyCost, sellValue, STARTING_COINS } from '@memex/shared';
import { buildApp } from '../src/app.js';
import { pool } from '../src/db.js';
import { noteNetWorths } from '../src/portfolio.js';
import { refreshRanking, takeSnapshots } from '../src/ranking.js';
import { redis } from '../src/redis.js';
import { seedMemes } from '../src/seedMemes.js';
import { addMeme, addTrader, as, trade, type Trader } from './helpers.js';

const app = await buildApp();
let maker: Trader;
let ann: Trader;
let bob: Trader;
let meme: string;
beforeEach(async () => {
  maker = await addTrader('maker');
  ann = await addTrader('ann');
  bob = await addTrader('bob');
  meme = await addMeme(maker.id);
});
const portfolio = async (who: Trader) => (await as(app, who, 'GET', '/me/portfolio')).json();
const ranking = async (who: Trader | null, period = 'today') =>
  (await as(app, who, 'GET', `/leaderboard?period=${period}`)).json();
const joinedDaysAgo = (days: number) =>
  pool.query("update users set created_at = created_at - $1 * interval '1 day'", [days]);
const snapshots = async () =>
  (
    await pool.query(
      `select username, net_worth, ist_today() - day as age from networth_snapshots
       join users on id = user_id order by username, day`,
    )
  ).rows;

describe('the portfolio', () => {
  it('starts at 10,000 coins', async () => {
    expect(await portfolio(ann)).toEqual({
      netWorth: STARTING_COINS,
      coins: STARTING_COINS,
      memes: 0,
      dayChange: 0,
      dayChangePct: 0,
      history: Object.fromEntries(
        ['1D', '1W', '1M', 'ALL'].map((r) => [r, [STARTING_COINS, STARTING_COINS]]),
      ),
      holdings: [],
      hasTraded: false,
    });
    expect((await as(app, null, 'GET', '/me/portfolio')).statusCode).toBe(401);
  });

  it('is worth exactly the same right after a buy, and after selling again', async () => {
    await trade(app, ann, 'buy', meme, 50);
    expect(await portfolio(ann)).toMatchObject({
      netWorth: STARTING_COINS,
      coins: STARTING_COINS - 512_500,
      memes: 512_500,
      hasTraded: true,
      holdings: [{ memeId: meme, shares: 50, value: 512_500, profit: 0, profitPct: 0 }],
    });
    await trade(app, ann, 'sell', meme, 50);
    expect(await portfolio(ann)).toMatchObject({ coins: STARTING_COINS, holdings: [] });
  });

  it('adds up coins and the sell value of every holding', async () => {
    const other = await addMeme(maker.id, 'Other');
    await trade(app, ann, 'buy', meme, 100);
    await trade(app, ann, 'buy', other, 10);
    await trade(app, bob, 'buy', meme, 200);
    const p = await portfolio(ann);
    const coins = STARTING_COINS - buyCost(0, 100) - buyCost(0, 10);
    const memes = sellValue(300, 100) + sellValue(10, 10);
    expect(p).toMatchObject({ coins, memes, netWorth: coins + memes });
    expect(p.dayChange).toBe(sellValue(300, 100) - buyCost(0, 100));
    expect(p.holdings.map((h: { title: string }) => h.title)).toEqual(['A meme', 'Other']);
    const { rows } = await pool.query('select net_worth from net_worths where user_id = $1', [
      ann.id,
    ]);
    expect(rows[0].net_worth).toBe(p.netWorth);
  });

  it('draws the last day from the notes the worker keeps', async () => {
    await trade(app, ann, 'buy', meme, 100);
    await noteNetWorths();
    await trade(app, bob, 'buy', meme, 200);
    await noteNetWorths();
    const { history, netWorth } = await portfolio(ann);
    expect(history['1D']).toEqual([STARTING_COINS, netWorth, netWorth]);
  });
});

describe('snapshots', () => {
  it('are taken once a day, at 10,000 for whoever joined today', async () => {
    await joinedDaysAgo(3);
    const cat = await addTrader('cat');
    await trade(app, ann, 'buy', meme, 100);
    await trade(app, cat, 'buy', meme, 100);
    await redis.flushdb();
    await pool.query('delete from networth_snapshots');
    expect(await takeSnapshots()).toBe(4);
    expect(await takeSnapshots()).toBe(0);
    const worth = Object.fromEntries((await snapshots()).map((s) => [s.username, s.net_worth]));
    expect(worth).toEqual({
      ann: STARTING_COINS + sellValue(200, 100) - buyCost(0, 100),
      bob: STARTING_COINS,
      cat: STARTING_COINS,
      maker: STARTING_COINS,
    });
  });

  it('leave out the house account', async () => {
    await seedMemes();
    await takeSnapshots();
    expect((await snapshots()).map((s) => s.username)).toEqual(['ann', 'bob', 'maker']);
  });
});

describe('the leaderboard', () => {
  it('is empty until somebody trades, and then has them at once', async () => {
    expect(await ranking(ann)).toEqual({ entries: [], you: null });
    const receipt = (await trade(app, ann, 'buy', meme, 50)).json();
    expect(receipt.rankToday).toBe(1);
    expect(await ranking(ann)).toEqual({
      entries: [{ rank: 1, username: 'ann', gainPct: 0, isYou: true }],
      you: { rank: 1, gainPct: 0, next: null },
    });
    expect((await ranking(bob)).you).toBeNull();
    expect((await ranking(null)).entries).toHaveLength(1);
  });

  it('ranks the gain since midnight against the snapshot, and all time against the start', async () => {
    await joinedDaysAgo(2);
    await pool.query(
      `insert into networth_snapshots select id, ist_today(),
         case username when 'ann' then 12500000 else 8000000 end from users`,
    );
    await pool.query("update users set coins = 13000000 where username = 'ann'"); // +4% today
    await pool.query("update users set coins = 8800000 where username = 'bob'"); // +10% today
    await trade(app, ann, 'buy', meme, 1);
    await trade(app, bob, 'buy', meme, 1);
    await refreshRanking();
    const day = await ranking(ann);
    expect(day.entries.map((e: object) => Object.values(e))).toEqual([
      [1, 'bob', 10, false],
      [2, 'ann', 4, true],
    ]);
    expect(day.you).toEqual({
      rank: 2,
      gainPct: 4,
      next: { rank: 1, username: 'bob', gapPct: 6 },
    });
    const all = await ranking(ann, 'all');
    expect(all.entries.map((e: object) => Object.values(e))).toEqual([
      [1, 'ann', 30, true],
      [2, 'bob', -12, false],
    ]);
    expect(await portfolio(ann)).toMatchObject({ dayChange: 500_010, dayChangePct: 4 });
  });

  it('puts whoever joined first ahead on a tie', async () => {
    for (const who of [bob, maker, ann]) await trade(app, who, 'buy', await addMeme(ann.id), 5);
    await refreshRanking();
    const names = (await ranking(null)).entries.map((e: { username: string }) => e.username);
    expect(names).toEqual(['maker', 'ann', 'bob']);
  });

  it('shows the top 100 and still tells you your rank below them', async () => {
    const { rows } = await pool.query<{ id: string }>(
      `insert into users (email, username, coins, adult_confirmed_at, terms_accepted_at, terms_version)
       select 'tr' || i || '@example.com', 'tr' || i, 10000000 + i * 100000, now(), now(), 'test'
       from generate_series(1, 105) i returning id`,
    );
    await pool.query(
      `insert into trades (meme_id, user_id, side, shares, amount, supply_before, price_after,
                           idempotency_key)
       select $1, unnest($2::uuid[]), 'buy', 1, 1, 0, 10010, gen_random_uuid()`,
      [meme, rows.map((r) => r.id)],
    );
    await trade(app, ann, 'buy', meme, 1);
    await refreshRanking();
    const board = await ranking(ann);
    expect(board.entries).toHaveLength(100);
    expect(board.entries[0]).toEqual({ rank: 1, username: 'tr105', gainPct: 105, isYou: false });
    expect(board.you).toMatchObject({ rank: 106, next: { rank: 105, username: 'tr1' } });
  });

  it('never ranks the house or a deleted account', async () => {
    await trade(app, ann, 'buy', meme, 1);
    await trade(app, bob, 'buy', meme, 1);
    await pool.query("update users set is_house = true where username = 'ann'");
    await pool.query("update users set deleted_at = now() where username = 'bob'");
    await refreshRanking();
    expect((await ranking(null)).entries).toEqual([]);
  });
});

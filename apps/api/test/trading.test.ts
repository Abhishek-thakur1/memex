import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { buyCost, sellValue, STARTING_COINS } from '@memex/shared';
import { buildApp } from '../src/app.js';
import { pool } from '../src/db.js';
import { refreshMarket } from '../src/market.js';
import { redis } from '../src/redis.js';
import { addMeme, addTrader, as, trade, type Trader } from './helpers.js';

const app = await buildApp();
let maker: Trader;
let ann: Trader;
let bob: Trader;
let meme: string;
beforeEach(async () => {
  [maker, ann, bob] = (await Promise.all(['maker', 'ann', 'bob'].map(addTrader))) as [
    Trader,
    Trader,
    Trader,
  ];
  meme = await addMeme(maker.id);
});

const coinsOf = async (who: Trader) =>
  (await pool.query('select coins from users where id = $1', [who.id])).rows[0].coins as number;
const supplyOf = async (id: string) =>
  (await pool.query('select supply from memes where id = $1', [id])).rows[0].supply as number;
const stakeOf = async (who: Trader) =>
  (await pool.query('select shares, cost from holdings where user_id = $1', [who.id])).rows[0];
const answer = (res: { statusCode: number; json: () => { error?: { code: string } } }) => [
  res.statusCode,
  res.json().error?.code,
];

describe('a trade', () => {
  it('moves the exact amount, and selling gives exactly all of it back', async () => {
    const bought = await trade(app, ann, 'buy', meme, 50);
    expect(bought.json()).toMatchObject({
      trade: { side: 'buy', shares: 50, amount: 512_500, priceAfter: 10_500, title: 'A meme' },
      coins: STARTING_COINS - 512_500,
      sharesHeld: 50,
      holders: 1,
      change24h: 5,
    });
    expect([await supplyOf(meme), await stakeOf(ann)]).toEqual([50, { shares: 50, cost: 512_500 }]);

    const sold = await trade(app, ann, 'sell', meme, 50);
    expect(sold.json()).toMatchObject({ coins: STARTING_COINS, sharesHeld: 0, holders: 0 });
    expect([await supplyOf(meme), await stakeOf(ann)]).toEqual([0, undefined]);
  });

  it('costs what the quote said', async () => {
    await trade(app, bob, 'buy', meme, 123);
    for (const [side, shares] of [
      ['buy', 77],
      ['sell', 30],
    ] as const) {
      if (side === 'sell') await trade(app, ann, 'buy', meme, 40);
      const quote = (
        await as(app, null, 'GET', `/memes/${meme}/quote?side=${side}&shares=${shares}`)
      ).json();
      const done = (await trade(app, ann, side, meme, shares)).json();
      expect([done.trade.amount, done.trade.priceAfter]).toEqual([quote.amount, quote.priceAfter]);
    }
  });

  it('pays later buyers’ coins to earlier ones, and none from nowhere', async () => {
    await trade(app, ann, 'buy', meme, 100);
    await trade(app, bob, 'buy', meme, 100);
    await trade(app, ann, 'sell', meme, 100);
    await trade(app, bob, 'sell', meme, 100);
    expect(await coinsOf(ann)).toBe(STARTING_COINS + 1_000_000 / 10);
    expect((await coinsOf(ann)) + (await coinsOf(bob))).toBe(2 * STARTING_COINS);
  });

  it('needs a whole number of shares from 1 to 1000, and a limit that fits the side', async () => {
    for (const shares of [0, -5, 1.5, 1001, '10', null])
      expect(answer(await trade(app, ann, 'buy', meme, shares as number))).toEqual([
        400,
        'INVALID_REQUEST',
      ]);
    expect(answer(await trade(app, ann, 'buy', meme, 1, { maxAmount: undefined }))[0]).toBe(400);
    expect(answer(await trade(app, ann, 'sell', meme, 1, { minAmount: undefined }))[0]).toBe(400);
    expect(answer(await trade(app, ann, 'buy', meme, 1, { idempotencyKey: 'x' }))[0]).toBe(400);
    for (const shares of ['0', '1001', 'x'])
      expect(
        (await as(app, null, 'GET', `/memes/${meme}/quote?side=buy&shares=${shares}`)).statusCode,
      ).toBe(400);
  });

  it('is refused when the meme is not live, you have no name, or nobody is signed in', async () => {
    const gone = await addMeme(maker.id, 'Gone', 'removed');
    expect(answer(await trade(app, ann, 'buy', gone, 1))).toEqual([404, 'MEME_UNAVAILABLE']);
    expect(answer(await trade(app, ann, 'buy', randomUUID(), 1))).toEqual([
      404,
      'MEME_UNAVAILABLE',
    ]);
    await pool.query('update users set username = null where id = $1', [bob.id]);
    expect(answer(await trade(app, bob, 'buy', meme, 1))).toEqual([403, 'PROFILE_REQUIRED']);
    expect((await as(app, null, 'POST', '/trades', {})).statusCode).toBe(401);
  });

  it('is limited to 30 a minute', async () => {
    for (let i = 0; i < 30; i++) await trade(app, ann, 'sell', meme, 1);
    expect(answer(await trade(app, ann, 'buy', meme, 1))).toEqual([429, 'RATE_LIMITED']);
  });
});

describe('guards', () => {
  it('refuses more than you can pay or hold, and changes nothing', async () => {
    await pool.query('update users set coins = 10004 where id = $1', [ann.id]);
    expect(answer(await trade(app, ann, 'buy', meme, 1))).toEqual([422, 'INSUFFICIENT_COINS']);
    await pool.query('update users set coins = 10005 where id = $1', [ann.id]);
    expect((await trade(app, ann, 'buy', meme, 1)).json().coins).toBe(0);

    await trade(app, bob, 'buy', meme, 10);
    expect(answer(await trade(app, ann, 'sell', meme, 2))).toEqual([422, 'INSUFFICIENT_SHARES']);
    expect(answer(await trade(app, maker, 'sell', meme, 1))).toEqual([422, 'INSUFFICIENT_SHARES']);
    expect([await supplyOf(meme), await coinsOf(ann), await coinsOf(maker)]).toEqual([
      11,
      0,
      STARTING_COINS,
    ]);
  });

  it('refuses a total past your limit, to the unit', async () => {
    const quoted = buyCost(0, 50);
    await trade(app, bob, 'buy', meme, 1);
    expect(answer(await trade(app, ann, 'buy', meme, 50, { maxAmount: quoted }))).toEqual([
      409,
      'PRICE_MOVED',
    ]);
    expect(await coinsOf(ann)).toBe(STARTING_COINS);
    const exact = { maxAmount: buyCost(1, 50) };
    expect((await trade(app, ann, 'buy', meme, 50, exact)).statusCode).toBe(200);

    await trade(app, bob, 'sell', meme, 1);
    expect(
      answer(await trade(app, ann, 'sell', meme, 50, { minAmount: sellValue(51, 50) })),
    ).toEqual([409, 'PRICE_MOVED']);
    const fair = { minAmount: sellValue(50, 50) };
    expect((await trade(app, ann, 'sell', meme, 50, fair)).statusCode).toBe(200);
  });
});

describe('average cost', () => {
  it('leaves with the part you sell, rounded down', async () => {
    await trade(app, ann, 'buy', meme, 50); // 512,500
    await trade(app, ann, 'buy', meme, 30); // + 319,500 = 832,000 for 80
    expect(await stakeOf(ann)).toEqual({ shares: 80, cost: 832_000 });
    await trade(app, ann, 'sell', meme, 33);
    expect(await stakeOf(ann)).toEqual({ shares: 47, cost: 488_800 });
    await trade(app, ann, 'sell', meme, 7);
    expect(await stakeOf(ann)).toEqual({ shares: 40, cost: 416_000 });
    await trade(app, ann, 'buy', meme, 1); // at supply 40: 10,405
    expect(await stakeOf(ann)).toEqual({ shares: 41, cost: 426_405 });
    await trade(app, ann, 'sell', meme, 2); // 426,405 × 39 / 41 = 405,604.75…
    expect(await stakeOf(ann)).toEqual({ shares: 39, cost: 405_604 });
  });

  it('keeps profit right through several buys and sells', async () => {
    await trade(app, ann, 'buy', meme, 100); // 1,050,000
    await trade(app, bob, 'buy', meme, 200);
    await trade(app, ann, 'sell', meme, 40);
    const { stake } = (await as(app, ann, 'GET', `/memes/${meme}`)).json();
    const value = sellValue(260, 60);
    expect(stake).toMatchObject({ shares: 60, cost: 630_000, value, profit: value - 630_000 });
    // What she made already, plus what she would make now, is her whole gain.
    const made = sellValue(300, 40) - 420_000;
    expect((await coinsOf(ann)) + value - STARTING_COINS).toBe(made + stake.profit);
  });
});

describe('at the same time', () => {
  it('two buys can’t spend the same coins', async () => {
    const other = await addMeme(maker.id, 'Other');
    const both = await Promise.all([
      trade(app, ann, 'buy', meme, 600),
      trade(app, ann, 'buy', other, 600),
    ]);
    expect(both.map((r) => r.statusCode).sort()).toEqual([200, 422]);
    expect(await coinsOf(ann)).toBe(STARTING_COINS - buyCost(0, 600));
  });

  it('the same order sent many times trades once and answers the same', async () => {
    const order = { idempotencyKey: randomUUID() };
    const all = await Promise.all(
      Array.from({ length: 8 }, () => trade(app, ann, 'buy', meme, 50, order)),
    );
    expect(new Set(all.map((r) => r.body)).size).toBe(1);
    expect([await supplyOf(meme), await coinsOf(ann)]).toEqual([50, STARTING_COINS - 512_500]);
    // Later too, even when the price has moved or the meme is gone.
    await trade(app, bob, 'buy', meme, 500);
    await pool.query("update memes set status = 'removed'");
    const late = await trade(app, ann, 'buy', meme, 50, { ...order, maxAmount: 1 });
    expect(late.json().trade).toEqual(all[0]?.json().trade);
    // The key belongs to one trader: the same one from someone else is a new order.
    await pool.query("update memes set status = 'live'");
    expect((await trade(app, bob, 'buy', meme, 1, order)).json().trade.shares).toBe(1);
  });

  it('a busy market keeps every total right and never deadlocks', async () => {
    const memes = [meme, await addMeme(maker.id, 'B'), await addMeme(maker.id, 'C')];
    const traders = [ann, bob, maker, await addTrader('cat'), await addTrader('dan')];
    const jobs = Array.from({ length: 125 }, (_, i) => {
      const who = traders[i % 5] as Trader;
      const what = memes[(i * 7) % 3] as string;
      if (i % 11 === 0) return as(app, who, 'PUT', `/memes/${what}/like`);
      if (i % 25 === 3) return refreshMarket();
      return trade(app, who, i % 3 === 2 ? 'sell' : 'buy', what, 1 + ((i * 13) % 90));
    });
    const codes = new Set((await Promise.all(jobs)).map((r) => (r ? r.statusCode : 200)));
    for (const code of codes) expect([200, 422]).toContain(code);

    const { rows } = await pool.query(
      `select supply, (select coalesce(sum(shares), 0)::int from holdings where meme_id = id) as held
       from memes`,
    );
    for (const row of rows) expect(row.held).toBe(row.supply);
    // Coins in hand plus the coins paid into every curve are exactly what people started with.
    const inCurves = rows.reduce((sum, row) => sum + buyCost(0, row.supply), 0);
    const total = await pool.query('select sum(coins)::bigint as coins from users');
    expect(total.rows[0].coins + inCurves).toBe(traders.length * STARTING_COINS);
  });
});

it('lists your trades, newest first, a page at a time', async () => {
  for (let i = 1; i <= 32; i++) {
    await trade(app, ann, 'buy', meme, i);
    if (i === 20) await redis.flushdb(); // Not a test of the limit.
  }
  await trade(app, bob, 'buy', meme, 99);
  const first = (await as(app, ann, 'GET', '/me/trades')).json();
  const second = (await as(app, ann, 'GET', `/me/trades?cursor=${first.nextCursor}`)).json();
  const shares = [...first.items, ...second.items].map((t: { shares: number }) => t.shares);
  expect(shares).toEqual(Array.from({ length: 32 }, (_, i) => 32 - i));
  expect([first.items.length, second.nextCursor]).toEqual([30, null]);
  expect((await as(app, ann, 'GET', '/me/trades?cursor=x')).statusCode).toBe(400);
});

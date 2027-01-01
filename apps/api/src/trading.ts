import type pg from 'pg';
import {
  buyCost,
  costAfterSale,
  priceAt,
  sellValue,
  TradePage,
  TradeQuote,
  TradeReceipt,
  type TradeOrder,
  type TradeRecord,
  type TradeSide,
} from '@memex/shared';
import { unauthenticated } from './auth/tokens.js';
import { pool, transaction } from './db.js';
import { AppError } from './errors.js';
import { pct, unavailable } from './market.js';
import { rankTrader } from './ranking.js';

const PAGE = 30;

const noShares = () => new AppError(422, 'INSUFFICIENT_SHARES', 'You don’t own that many shares.');

/** What a trade would cost or pay right now. */
export async function getQuote(
  memeId: string,
  side: TradeSide,
  shares: number,
): Promise<TradeQuote> {
  const { rows } = await pool.query<{ supply: number }>(
    "select supply from memes where id = $1 and status = 'live'",
    [memeId],
  );
  if (!rows[0]) throw unavailable();
  const { supply } = rows[0];
  // The curve doesn't go below zero shares, so nobody can own that many either.
  if (side === 'sell' && shares > supply) throw noShares();
  return TradeQuote.parse({
    memeId,
    side,
    shares,
    supply,
    amount: side === 'buy' ? buyCost(supply, shares) : sellValue(supply, shares),
    priceBefore: priceAt(supply),
    priceAfter: priceAt(side === 'buy' ? supply + shares : supply - shares),
  });
}

/** Moves the shares and the coins. Returns the trade's id. Everything in here happens or none of it. */
async function trade(db: pg.PoolClient, userId: string, order: TradeOrder): Promise<number> {
  // Always the meme first and then the trader. With one order, two trades can wait for each other
  // but never in a circle.
  const memes = await db.query<{ status: string; supply: number }>(
    'select status, supply from memes where id = $1 for update',
    [order.memeId],
  );
  const users = await db.query<{ coins: number; username: string | null }>(
    `select coins, username from users
     where id = $1 and deleted_at is null and not is_house for update`,
    [userId],
  );
  const user = users.rows[0];
  if (!user) throw unauthenticated();

  // Checked after locking the trader, so the same order sent twice at once can't pass both times.
  const earlier = await db.query<{ id: number }>(
    'select id from trades where user_id = $1 and idempotency_key = $2',
    [userId, order.idempotencyKey],
  );
  if (earlier.rows[0]) return earlier.rows[0].id;

  const meme = memes.rows[0];
  if (meme?.status !== 'live') throw unavailable();
  if (user.username === null) {
    throw new AppError(403, 'PROFILE_REQUIRED', 'Pick a trader name first.');
  }

  const { side, shares, memeId } = order;
  const { supply } = meme;
  const held = await db.query<{ shares: number; cost: number }>(
    'select shares, cost from holdings where user_id = $1 and meme_id = $2',
    [userId, memeId],
  );
  const stake = held.rows[0] ?? { shares: 0, cost: 0 };
  if (side === 'sell' && shares > stake.shares) throw noShares();

  const amount = side === 'buy' ? buyCost(supply, shares) : sellValue(supply, shares);
  if (side === 'buy' ? amount > order.maxAmount : amount < order.minAmount) {
    throw new AppError(409, 'PRICE_MOVED', 'Price changed — review new total');
  }
  if (side === 'buy' && amount > user.coins) {
    throw new AppError(422, 'INSUFFICIENT_COINS', 'You don’t have enough coins for that.');
  }

  const after = side === 'buy' ? supply + shares : supply - shares;
  await db.query('update memes set supply = $2 where id = $1', [memeId, after]);
  await db.query('update users set coins = coins + $2 where id = $1', [
    userId,
    side === 'buy' ? -amount : amount,
  ]);
  if (side === 'buy') {
    await db.query(
      `insert into holdings (meme_id, user_id, shares, cost) values ($1, $2, $3, $4)
       on conflict (user_id, meme_id) do update
       set shares = holdings.shares + excluded.shares, cost = holdings.cost + excluded.cost`,
      [memeId, userId, shares, amount],
    );
  } else if (shares === stake.shares) {
    await db.query('delete from holdings where user_id = $1 and meme_id = $2', [userId, memeId]);
  } else {
    await db.query(
      'update holdings set shares = $3, cost = $4 where user_id = $1 and meme_id = $2',
      [userId, memeId, stake.shares - shares, costAfterSale(stake.cost, stake.shares, shares)],
    );
  }
  const { rows } = await db.query<{ id: number }>(
    `insert into trades (meme_id, user_id, side, shares, amount, supply_before, price_after,
                         idempotency_key)
     values ($1, $2, $3, $4, $5, $6, $7, $8) returning id`,
    [memeId, userId, side, shares, amount, supply, priceAt(after), order.idempotencyKey],
  );
  if (!rows[0]) throw new Error('The trade was not saved');
  return rows[0].id;
}

type TradeRow = {
  id: number;
  meme_id: string;
  title: string;
  image_url: string;
  side: TradeSide;
  shares: number;
  amount: number;
  price_after: number;
  created_at: Date;
};
const COLUMNS = `t.id, t.meme_id, m.title, m.image_url, t.side, t.shares, t.amount, t.price_after,
  t.created_at`;
const toRecord = (row: TradeRow): TradeRecord => ({
  id: String(row.id),
  memeId: row.meme_id,
  title: row.title,
  imageUrl: row.image_url,
  side: row.side,
  shares: row.shares,
  amount: row.amount,
  priceAfter: row.price_after,
  at: row.created_at.toISOString(),
});

export async function placeTrade(userId: string, order: TradeOrder): Promise<TradeReceipt> {
  const id = await transaction((db) => trade(db, userId, order));
  const { rows } = await pool.query<
    TradeRow & { coins: number; held: number; supply: number; open: number; holders: number }
  >(
    `select ${COLUMNS}, u.coins, coalesce(h.shares, 0) as held, m.supply,
            price_at(m.id, now() - interval '24 hours') as open,
            (select count(*) from holdings o where o.meme_id = m.id) as holders
     from trades t
     join memes m on m.id = t.meme_id
     join users u on u.id = t.user_id
     left join holdings h on h.meme_id = t.meme_id and h.user_id = t.user_id
     where t.id = $1`,
    [id],
  );
  const row = rows[0];
  if (!row) throw new Error('The trade was not found');
  return TradeReceipt.parse({
    trade: toRecord(row),
    coins: row.coins,
    sharesHeld: row.held,
    change24h: pct(priceAt(row.supply), row.open),
    holders: row.holders,
    rankToday: await rankTrader(userId),
  });
}

/** Your trades, newest first. */
export async function listTrades(userId: string, cursor?: string): Promise<TradePage> {
  if (cursor !== undefined && !/^\d{1,15}$/.test(cursor)) {
    throw new AppError(400, 'INVALID_REQUEST', 'That page doesn’t exist.');
  }
  const { rows } = await pool.query<TradeRow>(
    `select ${COLUMNS} from trades t join memes m on m.id = t.meme_id
     where t.user_id = $1 and ($2::bigint is null or t.id < $2)
     order by t.id desc limit $3`,
    [userId, cursor ?? null, PAGE + 1],
  );
  const items = rows.slice(0, PAGE).map(toRecord);
  return TradePage.parse({
    items,
    nextCursor: rows.length > PAGE ? (items.at(-1)?.id ?? null) : null,
  });
}

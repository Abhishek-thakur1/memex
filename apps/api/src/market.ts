import {
  HistoryRange,
  MemePage,
  MemeView,
  priceAt,
  PriceHistory,
  sellValue,
  type MemeSort,
  type MemeSummary,
  type Stake,
} from '@memex/shared';
import { pool, transaction } from './db.js';
import { AppError } from './errors.js';
import { redis } from './redis.js';

const PAGE = 20;
/** How long a list somebody is scrolling through stays the same. */
const LIST_SECONDS = 15 * 60;

export const unavailable = () =>
  new AppError(404, 'MEME_UNAVAILABLE', 'This meme isn’t listed any more.');

/** One decimal, in percent. `-0` would show as "▼ −0.0%". */
export const pct = (now: number, before: number): number =>
  Math.round((now / before - 1) * 1000) / 10 || 0;

type Row = {
  id: string;
  title: string;
  username: string;
  avatar_color: MemeSummary['creatorColor'];
  image_url: string;
  supply: number;
  open: number;
  holders: number;
  likes: number;
  liked: boolean;
  spark: number[];
};

/** Needs `memes m join users c on c.id = m.creator_id`, and the viewer's id or null as $1. */
const COLUMNS = `m.id, m.title, c.username, c.avatar_color, m.image_url, m.supply,
  price_at(m.id, now() - interval '24 hours') as open,
  (select count(*) from holdings h where h.meme_id = m.id) as holders,
  (select count(*) from meme_likes l where l.meme_id = m.id) as likes,
  exists (select 1 from meme_likes l where l.meme_id = m.id and l.user_id = $1) as liked,
  array(select price_at(m.id, now() - i * interval '4 hours')
        from generate_series(6, 1, -1) i)::float8[] as spark`;
const FROM = 'from memes m join users c on c.id = m.creator_id';

function toSummary(row: Row): MemeSummary {
  const price = priceAt(row.supply);
  return {
    id: row.id,
    title: row.title,
    creatorName: row.username,
    creatorColor: row.avatar_color,
    imageUrl: row.image_url,
    supply: row.supply,
    price,
    change24h: pct(price, row.open),
    holders: row.holders,
    likes: row.likes,
    liked: row.liked,
    spark: [...row.spark, price],
  };
}

/** Profit on shares that cost `cost` and would sell for the value on the curve now. */
export function toStake(supply: number, shares: number, cost: number): Stake {
  const value = sellValue(supply, shares);
  // A cost of 0 needs a tiny rounded-down rest of a sale. There is no percentage of nothing.
  return {
    shares,
    cost,
    value,
    profit: value - cost,
    profitPct: cost === 0 ? 0 : pct(value, cost),
  };
}

/**
 * Works out hype and the order of each list. The worker does this every minute.
 *
 * Hype: 3 points for each different buyer, 1 for each like and 5 for being new. Every point halves
 * each 12 hours. How many shares someone buys does not count, and neither do the creator's own
 * buys and likes, so nobody can buy a meme to the top alone. Hype never touches the price.
 */
export async function refreshMarket(): Promise<void> {
  // Past two weeks a point is worth nothing. Stopping there also keeps power() from underflowing.
  const points = (at: string) =>
    `power(0.5, least(extract(epoch from now() - ${at}) / 43200, 28))::float8`;
  const lists = await transaction(async (db) => {
    await db.query(`
      update memes m set hype = 5 * ${points('m.created_at')}
        + 3 * coalesce((select sum(${points('b.at')}) from (
              select max(t.created_at) as at from trades t
              where t.meme_id = m.id and t.side = 'buy' and t.user_id <> m.creator_id
                and t.created_at > now() - interval '14 days'
              group by t.user_id) b), 0)
        + coalesce((select sum(${points('l.created_at')}) from meme_likes l
              where l.meme_id = m.id and l.user_id <> m.creator_id
                and l.created_at > now() - interval '14 days'), 0)
      where m.status = 'live'`);
    const { rows } = await db.query<{ trending: string[]; top: string[]; losers: string[] }>(`
      with live as (
        select id, hype, created_at,
               (10000 + 10 * supply)::float8 / price_at(id, now() - interval '24 hours') as change
        from memes where status = 'live')
      select coalesce(array_agg(id order by hype desc, created_at desc, id), '{}') as trending,
             coalesce(array_agg(id order by change desc, hype desc, id), '{}') as top,
             coalesce(array_agg(id order by change, hype desc, id), '{}') as losers
      from live`);
    return rows[0];
  });
  // Each refresh writes new lists, so the one you are scrolling through doesn't shuffle.
  const version = Date.now().toString(36);
  const write = redis.multi();
  for (const [sort, ids] of Object.entries(lists ?? {})) {
    if (ids.length === 0) continue;
    write.rpush(`market:${sort}:${version}`, ...ids);
    write.expire(`market:${sort}:${version}`, LIST_SECONDS);
  }
  write.set('market:version', version, 'EX', LIST_SECONDS);
  await write.exec();
}

const badCursor = () => new AppError(400, 'INVALID_REQUEST', 'That page doesn’t exist.');

async function rankedIds(sort: MemeSort, cursor?: string) {
  const [, from, at] = /^([a-z0-9]+)\.(\d{1,7})$/.exec(cursor ?? '') ?? [];
  if (cursor !== undefined && !from) throw badCursor();
  let version = from && (await redis.exists(`market:${sort}:${from}`)) ? from : null;
  version ??= await redis.get('market:version');
  if (!version) {
    // The worker hasn't run yet, or has been down for a while.
    await refreshMarket();
    version = await redis.get('market:version');
  }
  const start = Number(at ?? 0);
  const ids = await redis.lrange(`market:${sort}:${version}`, start, start + PAGE);
  return {
    ids: ids.slice(0, PAGE),
    nextCursor: ids.length > PAGE ? `${version}.${start + PAGE}` : null,
  };
}

async function newestIds(cursor?: string) {
  const [at, after] = cursor ? Buffer.from(cursor, 'base64url').toString().split('|') : [];
  if (
    cursor !== undefined &&
    !(/^[\d\-:. +]+$/.test(at ?? '') && /^[\da-f-]{36}$/.test(after ?? ''))
  )
    throw badCursor();
  const { rows } = await pool.query<{ id: string; at: string }>(
    `select id, created_at::text as at from memes
     where status = 'live' and ($1::timestamptz is null or (created_at, id) < ($1, $2::uuid))
     order by created_at desc, id desc limit $3`,
    [at ?? null, after ?? null, PAGE + 1],
  );
  const last = rows[PAGE - 1];
  return {
    ids: rows.slice(0, PAGE).map((r) => r.id),
    nextCursor:
      rows.length > PAGE && last
        ? Buffer.from(`${last.at}|${last.id}`).toString('base64url')
        : null,
  };
}

export async function listMemes(
  sort: MemeSort,
  cursor: string | undefined,
  viewer: string | null,
): Promise<MemePage> {
  const { ids, nextCursor } = await (sort === 'new' ? newestIds(cursor) : rankedIds(sort, cursor));
  const { rows } = await pool.query<Row>(
    `select ${COLUMNS} ${FROM} where m.id = any($2) and m.status = 'live'
     order by array_position($2, m.id)`,
    [viewer, ids],
  );
  return MemePage.parse({ items: rows.map(toSummary), nextCursor });
}

export async function getMeme(id: string, viewer: string | null): Promise<MemeView> {
  const { rows } = await pool.query<
    Row & { created_at: Date; mine: boolean; shares: number | null; cost: number | null }
  >(
    `select ${COLUMNS}, m.created_at, coalesce(m.creator_id = $1, false) as mine, h.shares, h.cost
     ${FROM} left join holdings h on h.meme_id = m.id and h.user_id = $1
     where m.id = $2 and m.status = 'live'`,
    [viewer, id],
  );
  const row = rows[0];
  if (!row) throw unavailable();
  return MemeView.parse({
    ...toSummary(row),
    createdAt: row.created_at.toISOString(),
    mine: row.mine,
    stake:
      row.shares === null || row.cost === null ? null : toStake(row.supply, row.shares, row.cost),
  });
}

const SPAN: Record<HistoryRange, { hours: number | null; steps: number }> = {
  '1h': { hours: 1, steps: 30 },
  '1d': { hours: 24, steps: 48 },
  '7d': { hours: 24 * 7, steps: 56 },
  all: { hours: null, steps: 60 },
};

/** The price at evenly spaced moments. It only changes when someone trades. */
export async function getHistory(id: string, range: HistoryRange): Promise<PriceHistory> {
  const { hours, steps } = SPAN[range];
  const { rows } = await pool.query<{ at: Date; price: number }>(
    `select t.at, price_at(m.id, t.at) as price
     from (select id, greatest(created_at, now() - $2 * interval '1 hour') as start
           from memes where id = $1 and status = 'live') m,
          generate_series(0, $3::int) i,
          lateral (select m.start + (now() - m.start) * (i::float8 / $3::int) as at) t
     order by i`,
    [id, hours, steps],
  );
  if (rows.length === 0) throw unavailable();
  return PriceHistory.parse({
    range,
    points: rows.map((r) => ({ at: r.at.toISOString(), price: r.price })),
  });
}

/** Liking twice, or taking back a like you never gave, changes nothing. */
export async function setLike(id: string, userId: string, liked: boolean) {
  const { rowCount } = await pool.query("select 1 from memes where id = $1 and status = 'live'", [
    id,
  ]);
  if (!rowCount) throw unavailable();
  await pool.query(
    liked
      ? 'insert into meme_likes (meme_id, user_id) values ($1, $2) on conflict do nothing'
      : 'delete from meme_likes where meme_id = $1 and user_id = $2',
    [id, userId],
  );
  const { rows } = await pool.query<{ likes: number }>(
    'select count(*) as likes from meme_likes where meme_id = $1',
    [id],
  );
  return { liked, likes: rows[0]?.likes ?? 0 };
}

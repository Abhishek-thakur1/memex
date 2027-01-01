import { Ranking, type LeaderboardPeriod } from '@memex/shared';
import { pool } from './db.js';
import { redis } from './redis.js';

const DAY_SECONDS = 24 * 60 * 60;
const TOP = 100;
const PERIODS = ['today', 'all'] as const;

/** Net worth when today began. Somebody who joined today began with the starting coins. */
const DAY_OPEN = `coalesce((select s.net_worth from networth_snapshots s
                            where s.user_id = u.id and s.day = ist_today()), 10000000)`;

/** `member` sorts by who joined first, which is how Redis orders equal scores. */
const SCORES = `
  select to_char(extract(epoch from u.created_at) * 1000, 'FM000000000000000') || ':' || u.id
           as member,
         round((n.net_worth::numeric / nullif(${DAY_OPEN}, 0) - 1) * 100, 4)::float8 as today,
         round((n.net_worth::numeric / 10000000 - 1) * 100, 4)::float8 as "all"
  from users u join net_worths n on n.user_id = u.id
  where not u.is_house and u.deleted_at is null and u.username is not null
    and exists (select 1 from trades t where t.user_id = u.id)`;
type Score = { member: string; today: number | null; all: number };

async function today(): Promise<string> {
  const { rows } = await pool.query<{ day: string }>('select ist_today()::text as day');
  return rows[0]?.day ?? '';
}
// The day is in the name, so yesterday's ranking can never show up as today's.
const keyOf = (period: LeaderboardPeriod, day: string) => `rank:${period}:${day}`;
const readyKey = (day: string) => `rank:ready:${day}`;

/**
 * Saves everyone's net worth for today, once. It runs every minute on the minute, so normally that
 * is at 00:00 IST, and if the worker was down then it happens as soon as it is back.
 */
export async function takeSnapshots(): Promise<number> {
  const { rowCount } = await pool.query(
    `insert into networth_snapshots (user_id, day, net_worth)
     select u.id, ist_today(),
            -- Whoever joined today opened the day with the starting coins, whatever happened since.
            case when (u.created_at at time zone 'Asia/Kolkata')::date = ist_today()
                 then 10000000 else n.net_worth end
     from users u join net_worths n on n.user_id = u.id
     where not u.is_house and u.deleted_at is null
     on conflict do nothing`,
  );
  return rowCount ?? 0;
}

/** Scores are stored negative, so the best gain comes first and equal gains stay in joining order. */
const pairs = (rows: Score[], period: LeaderboardPeriod) =>
  rows.flatMap((r) => [-(r[period] ?? 0), r.member]);

/** Ranks everyone who has traded. The worker does this every minute. */
export async function refreshRanking(): Promise<void> {
  await takeSnapshots();
  const day = await today();
  const { rows } = await pool.query<Score>(SCORES);
  const write = redis.multi();
  for (const period of PERIODS) {
    const key = keyOf(period, day);
    // In one go, so nobody ever reads half a ranking.
    write.del(key);
    if (rows.length > 0) {
      write.zadd(key, ...pairs(rows, period));
      write.expire(key, DAY_SECONDS);
    }
  }
  // If the worker stops, the ranking is worked out again when somebody asks for it.
  write.set(readyKey(day), '1', 'EX', 5 * 60);
  await write.exec();
}

async function readyDay(): Promise<string> {
  const day = await today();
  if (!(await redis.exists(readyKey(day)))) await refreshRanking();
  return day;
}

/** Puts one trader in the ranking now instead of within a minute, and returns today's rank. */
export async function rankTrader(userId: string): Promise<number | null> {
  const day = await readyDay();
  const { rows } = await pool.query<Score>(`${SCORES} and u.id = $1`, [userId]);
  const score = rows[0];
  if (!score) return null;
  for (const period of PERIODS) {
    await redis.zadd(keyOf(period, day), ...pairs([score], period));
    await redis.expire(keyOf(period, day), DAY_SECONDS);
  }
  const place = await redis.zrank(keyOf('today', day), score.member);
  return place === null ? null : place + 1;
}

const idOf = (member: string) => member.slice(member.indexOf(':') + 1);
const round1 = (v: number) => Math.round(v * 10) / 10 || 0;

export async function getRanking(
  period: LeaderboardPeriod,
  viewer: string | null,
): Promise<Ranking> {
  const key = keyOf(period, await readyDay());
  const read = async (from: number, to: number) => {
    const flat = await redis.zrange(key, from, to, 'WITHSCORES');
    return Array.from({ length: flat.length / 2 }, (_, i) => ({
      rank: from + i + 1,
      id: idOf(flat[2 * i] ?? ''),
      gainPct: round1(-Number(flat[2 * i + 1])),
    }));
  };
  const top = await read(0, TOP - 1);

  const mine = viewer
    ? await pool.query<Score>(`${SCORES} and u.id = $1`, [viewer]).then((r) => r.rows[0]?.member)
    : undefined;
  const place = mine === undefined ? null : await redis.zrank(key, mine);
  const near = place === null ? [] : await read(Math.max(0, place - 1), place);

  const names = await pool.query<{ id: string; username: string }>(
    'select id, username from users where id = any($1) and deleted_at is null',
    [[...top, ...near].map((e) => e.id)],
  );
  const nameOf = new Map(names.rows.map((r) => [r.id, r.username]));
  const you = near.find((e) => e.id === viewer);
  const next = near.find((e) => e.id !== viewer);
  const nextName = next && nameOf.get(next.id);
  return Ranking.parse({
    entries: top.flatMap(({ rank, id, gainPct }) => {
      const username = nameOf.get(id);
      return username === undefined ? [] : [{ rank, username, gainPct, isYou: id === viewer }];
    }),
    you: you
      ? {
          rank: you.rank,
          gainPct: you.gainPct,
          next:
            next && nextName !== undefined
              ? {
                  rank: next.rank,
                  username: nextName,
                  gapPct: round1(next.gainPct - you.gainPct),
                }
              : null,
        }
      : null,
  });
}

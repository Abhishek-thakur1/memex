import { MyPortfolio, priceAt, STARTING_COINS } from '@memex/shared';
import { unauthenticated } from './auth/tokens.js';
import { pool } from './db.js';
import { pct, toStake } from './market.js';
import { redis } from './redis.js';

/** Most points in one chart. */
const POINTS = 60;
const worthKey = (userId: string) => `worth:${userId}`;

type Row = {
  coins: number;
  has_traded: boolean;
  meme_id: string | null;
  title: string;
  image_url: string;
  supply: number;
  shares: number;
  cost: number;
  spark: number[];
};

/** At most POINTS values, always with the first and the last. */
const thin = (values: number[]): number[] =>
  values.length <= POINTS
    ? values
    : Array.from(
        { length: POINTS },
        (_, i) => values[Math.round((i * (values.length - 1)) / (POINTS - 1))] ?? 0,
      );

export async function getPortfolio(userId: string): Promise<MyPortfolio> {
  const [mine, days, recent] = await Promise.all([
    // One query, so the coins and the holdings are from the same moment.
    pool.query<Row>(
      `select u.coins, exists (select 1 from trades t where t.user_id = u.id) as has_traded,
              m.id as meme_id, m.title, m.image_url, m.supply, h.shares, h.cost,
              case when m.id is not null then
                array(select price_at(m.id, now() - i * interval '4 hours')
                      from generate_series(6, 1, -1) i)::float8[] end as spark
       from users u
       left join holdings h on h.user_id = u.id
       left join memes m on m.id = h.meme_id
       where u.id = $1 and u.deleted_at is null`,
      [userId],
    ),
    pool.query<{ age: number; net_worth: number }>(
      `select ist_today() - day as age, net_worth from networth_snapshots
       where user_id = $1 order by day`,
      [userId],
    ),
    redis.lrange(worthKey(userId), 0, -1),
  ]);
  const user = mine.rows[0];
  if (!user) throw unauthenticated();

  const holdings = mine.rows
    .flatMap((r) => {
      if (r.meme_id === null) return [];
      const price = priceAt(r.supply);
      return {
        ...toStake(r.supply, r.shares, r.cost),
        memeId: r.meme_id,
        title: r.title,
        imageUrl: r.image_url,
        supply: r.supply,
        price,
        spark: [...r.spark, price],
      };
    })
    .sort((a, b) => b.value - a.value);
  const memes = holdings.reduce((sum, h) => sum + h.value, 0);
  const netWorth = user.coins + memes;
  // No snapshot yet means you joined today.
  const open = days.rows.find((d) => d.age === 0)?.net_worth ?? STARTING_COINS;

  const since = (age: number) => days.rows.filter((d) => d.age < age).map((d) => d.net_worth);
  const chart = (before: number[]) => thin([...(before.length ? before : [open]), netWorth]);
  const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
  const lastDay = recent
    .map((entry) => entry.split(':').map(Number))
    .flatMap(([at, worth]) => (at && worth !== undefined && at >= dayAgo ? [worth] : []));

  return MyPortfolio.parse({
    netWorth,
    coins: user.coins,
    memes,
    dayChange: netWorth - open,
    dayChangePct: pct(netWorth, open),
    history: {
      '1D': chart(lastDay),
      '1W': chart(since(7)),
      '1M': chart(since(30)),
      ALL: chart([STARTING_COINS, ...since(Infinity)]),
    },
    holdings,
    hasTraded: user.has_traded,
  });
}

/** Notes every trader's net worth, for the 1D chart. The worker does this every 10 minutes. */
export async function noteNetWorths(): Promise<void> {
  const { rows } = await pool.query<{ user_id: string; net_worth: number }>(
    `select n.user_id, n.net_worth from net_worths n join users u on u.id = n.user_id
     where not u.is_house and u.deleted_at is null
       and exists (select 1 from trades t where t.user_id = u.id)`,
  );
  const write = redis.pipeline();
  for (const row of rows) {
    const key = worthKey(row.user_id);
    write.rpush(key, `${Date.now()}:${row.net_worth}`);
    write.ltrim(key, -150, -1);
    write.expire(key, 25 * 60 * 60);
  }
  await write.exec();
}

-- Coins become whole units of 1/1000 coin. In those units the curve is exact: see curve.ts in
-- packages/shared. Nothing so far could hold less than that, but round up rather than take any.
alter table users alter column coins drop default;
alter table users alter column coins type bigint using ceil(coins * 1000)::bigint;
alter table users alter column coins set default 10000000;

-- The account that owns the seed memes. Nobody can sign in to it, so it never ticked the boxes.
alter table users add column is_house boolean not null default false;
alter table users drop constraint users_check;
alter table users add constraint users_check
  check (is_house or username is null or (adult_confirmed_at is not null
                                          and terms_accepted_at is not null
                                          and terms_version is not null));

create table memes (
  id         uuid primary key default gen_random_uuid(),
  creator_id uuid not null references users (id),
  title      text not null check (length(title) between 1 and 120),
  -- A full address, or a path on the API's own host.
  image_url  text not null,
  status     text not null default 'pending' check (status in ('live', 'pending', 'removed')),
  -- Shares out: always the sum of everyone's holdings. Only a trade changes it.
  supply     bigint not null default 0 check (supply >= 0),
  -- Written by the worker. Decides the order of Trending and never the price.
  hype       float8 not null default 0,
  created_at timestamptz not null default now()
);
create index memes_newest on memes (created_at desc, id desc) where status = 'live';
create index memes_creator on memes (creator_id);

-- In every table below meme_id comes before user_id. Foreign keys are checked in that order, which
-- is also the order a trade locks the two rows in, so none of them can deadlock with a trade.
create table holdings (
  meme_id uuid not null references memes (id),
  user_id uuid not null references users (id),
  shares  bigint not null check (shares > 0),
  -- What these shares cost, at average cost.
  cost    bigint not null check (cost >= 0),
  primary key (user_id, meme_id)
);
create index holdings_meme on holdings (meme_id);

create table trades (
  id              bigint generated always as identity primary key,
  meme_id         uuid not null references memes (id),
  user_id         uuid not null references users (id),
  side            text not null check (side in ('buy', 'sell')),
  shares          int not null check (shares between 1 and 1000),
  amount          bigint not null check (amount > 0),
  supply_before   bigint not null check (supply_before >= 0),
  price_after     bigint not null,
  idempotency_key uuid not null,
  -- The moment itself, not the start of the transaction: trades of one meme wait for each other.
  created_at      timestamptz not null default clock_timestamp(),
  unique (user_id, idempotency_key)
);
create index trades_meme on trades (meme_id, created_at desc, id desc) include (price_after);
create index trades_user on trades (user_id, id desc);

create table meme_likes (
  meme_id    uuid not null references memes (id),
  user_id    uuid not null references users (id),
  created_at timestamptz not null default now(),
  primary key (meme_id, user_id)
);

-- Net worth at 00:00 IST of each day. Today's leaderboard counts from here.
create table networth_snapshots (
  user_id   uuid not null references users (id),
  day       date not null,
  net_worth bigint not null,
  primary key (user_id, day)
);

-- sellValue() in curve.ts, for sums over many rows. A test checks that the two agree.
create function sell_value(supply bigint, shares bigint) returns bigint
  language sql immutable parallel safe
  return 10000 * shares + 10 * (supply - shares) * shares + 5 * shares * shares;

-- The price at a moment: what the last trade before it left behind, or the starting price.
create function price_at(meme uuid, moment timestamptz) returns bigint
  language sql stable parallel safe
  return coalesce((select t.price_after from trades t
                   where t.meme_id = meme and t.created_at <= moment
                   order by t.created_at desc, t.id desc limit 1), 10000);

create function ist_today() returns date
  language sql stable parallel safe
  return (now() at time zone 'Asia/Kolkata')::date;

-- Coins plus what every holding would pay if it were sold now.
create view net_worths as
  select u.id as user_id,
         u.coins + coalesce((select sum(sell_value(m.supply, h.shares))
                             from holdings h join memes m on m.id = h.meme_id
                             where h.user_id = u.id), 0)::bigint as net_worth
  from users u;

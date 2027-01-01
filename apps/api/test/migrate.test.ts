import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import { sellValue } from '@memex/shared';
import { pool, transaction } from '../src/db.js';
import { migrate } from '../src/migrate.js';

it('runs each migration once, even when two copies of the API start together', async () => {
  await pool.query('drop schema public cascade; create schema public');
  const [a, b] = await Promise.all([migrate(pool), migrate(pool)]);
  expect([...a, ...b]).toEqual(['001_auth.sql', '002_market.sql']);
  expect(await migrate(pool)).toEqual([]);
});

it('gives a new user 10,000 coins and never lets the balance go below 0', async () => {
  const { rows } = await pool.query(
    "insert into users (email) values ('a@example.com') returning coins",
  );
  expect(rows[0].coins).toBe(10_000_000);
  await expect(pool.query('update users set coins = -1')).rejects.toThrow('users_coins_check');
});

it('refuses a username without the age and Terms ticks', async () => {
  await expect(
    pool.query("insert into users (email, username) values ('a@example.com', 'abhi')"),
  ).rejects.toThrow('check constraint');
});

it('turns the coins people already have into 1/1000 coins', async () => {
  const sql = (name: string) => readFile(new URL(`../migrations/${name}`, import.meta.url), 'utf8');
  const [auth, market] = await Promise.all([sql('001_auth.sql'), sql('002_market.sql')]);
  const coins = await transaction(async (db) => {
    await db.query('create schema old; set local search_path to old');
    await db.query(auth);
    await db.query("insert into users (email) values ('a@example.com')");
    await db.query("insert into users (email, coins) values ('b@example.com', 9876.543)");
    await db.query(market);
    const { rows } = await db.query('select coins from users order by email');
    await db.query('drop schema old cascade');
    return rows.map((r) => r.coins);
  });
  expect(coins).toEqual([10_000_000, 9_876_543]);
});

it('has the same curve in SQL as in the shared code', async () => {
  for (const [supply, shares] of [
    [1, 1],
    [50, 50],
    [1234, 1000],
    [5_000_000, 250_000],
  ] as const) {
    const { rows } = await pool.query('select sell_value($1, $2) as value', [supply, shares]);
    expect(rows[0].value).toBe(sellValue(supply, shares));
  }
});

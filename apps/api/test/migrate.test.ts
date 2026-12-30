import { expect, it } from 'vitest';
import { pool } from '../src/db.js';
import { migrate } from '../src/migrate.js';

it('runs each migration once, even when two copies of the API start together', async () => {
  await pool.query('drop table users, otp_codes, refresh_tokens, migrations cascade');
  const [a, b] = await Promise.all([migrate(pool), migrate(pool)]);
  expect([...a, ...b]).toEqual(['001_auth.sql']);
  expect(await migrate(pool)).toEqual([]);
});

it('gives a new user 10,000 coins and never lets the balance go below 0', async () => {
  const { rows } = await pool.query(
    "insert into users (email) values ('a@example.com') returning coins",
  );
  expect(rows[0].coins).toBe('10000');
  await expect(pool.query('update users set coins = -1')).rejects.toThrow('users_coins_check');
});

it('refuses a username without the age and Terms ticks', async () => {
  await expect(
    pool.query("insert into users (email, username) values ('a@example.com', 'abhi')"),
  ).rejects.toThrow('check constraint');
});

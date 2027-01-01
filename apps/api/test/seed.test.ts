import { readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { pool } from '../src/db.js';
import { seedMemes } from '../src/seedMemes.js';

const app = await buildApp();
const all = async () => (await pool.query('select * from memes order by id')).rows;

it('lists every meme at supply 0 with a picture that loads', async () => {
  const count = readdirSync(new URL('../seed/images/', import.meta.url)).length;
  expect(await seedMemes()).toEqual({ added: count, skipped: 0 });
  const memes = await all();
  expect(memes).toHaveLength(count);
  for (const meme of memes) {
    expect(meme).toMatchObject({ status: 'live', supply: 0 });
    const res = await app.inject({ url: meme.image_url });
    expect([res.statusCode, res.headers['content-type']]).toEqual([200, 'image/png']);
  }
  expect((await pool.query('select 1 from trades')).rowCount).toBe(0);
});

it('changes nothing that already exists when it runs again', async () => {
  await seedMemes();
  const [first, second] = await all();
  await pool.query("insert into users (email) values ('a@example.com')");
  await pool.query(
    `insert into holdings (meme_id, user_id, shares, cost)
     select $1, id, 50, 512500 from users where email = 'a@example.com'`,
    [first.id],
  );
  await pool.query("update memes set supply = 50, title = 'Renamed' where id = $1", [first.id]);
  await pool.query("update memes set status = 'removed' where id = $1", [second.id]);
  const before = [await all(), (await pool.query('select * from holdings')).rows];

  expect(await seedMemes()).toEqual({ added: 0, skipped: before[0]?.length });
  expect([await all(), (await pool.query('select * from holdings')).rows]).toEqual(before);
  expect((await pool.query('select 1 from users where is_house')).rowCount).toBe(1);
});

it('adds only what is missing', async () => {
  await seedMemes();
  await pool.query('delete from memes where id = (select id from memes limit 1)');
  expect(await seedMemes()).toMatchObject({ added: 1 });
});

it('opens nothing outside the list of pictures', async () => {
  for (const file of ['nope.png', '..%2Fmemes.json', '%2e%2e%2f%2e%2e%2fpackage.json']) {
    expect((await app.inject({ url: `/v1/static/memes/${file}` })).statusCode).toBe(404);
  }
});

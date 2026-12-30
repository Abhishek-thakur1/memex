import { readdir, readFile } from 'node:fs/promises';
import type pg from 'pg';

const DIR = new URL('../migrations/', import.meta.url);
// Any fixed number: it only has to be the same for every copy of the API.
const LOCK = 7_301_001;

/**
 * Runs each new migrations/*.sql file once, in name order, each in its own transaction.
 * The lock makes a second copy of the API wait instead of running the same file.
 * Never edit a file that has already run anywhere: add a new one.
 */
export async function migrate(pool: pg.Pool): Promise<string[]> {
  const files = (await readdir(DIR)).filter((f) => f.endsWith('.sql')).sort();
  const client = await pool.connect();
  try {
    await client.query('select pg_advisory_lock($1)', [LOCK]);
    await client.query(
      'create table if not exists migrations (name text primary key, run_at timestamptz not null default now())',
    );
    const { rows } = await client.query<{ name: string }>('select name from migrations');
    const done = new Set(rows.map((r) => r.name));
    const added = files.filter((f) => !done.has(f));
    for (const name of added) {
      const sql = await readFile(new URL(name, DIR), 'utf8');
      await client.query('begin');
      await client.query(sql);
      await client.query('insert into migrations (name) values ($1)', [name]);
      await client.query('commit');
    }
    return added;
  } finally {
    // Closing the connection drops the lock and any half-done transaction with it.
    client.release(true);
  }
}

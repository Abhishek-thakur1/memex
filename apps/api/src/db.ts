import pg from 'pg';
import { env } from './env.js';

// BIGINT (coins, prices, supply) comes back as a string by default. Amounts are whole units of 1/1000
// coin, so a number holds them exactly. Past that limit, stop instead of quietly being wrong.
pg.types.setTypeParser(pg.types.builtins.INT8, (text) => {
  const value = Number(text);
  if (!Number.isSafeInteger(value)) throw new Error('A bigint is too large for a number');
  return value;
});

export const pool = new pg.Pool({
  connectionString: env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
});

export async function pingDb(): Promise<boolean> {
  try {
    await pool.query('select 1');
    return true;
  } catch {
    return false;
  }
}

/** Runs `work` in one transaction: all of it is saved, or, if it throws, none of it. */
export async function transaction<T>(work: (db: pg.PoolClient) => Promise<T>): Promise<T> {
  const db = await pool.connect();
  let broken = false;
  try {
    await db.query('begin');
    const result = await work(db);
    await db.query('commit');
    return result;
  } catch (error) {
    // If even the rollback fails, throw the connection away instead of reusing it.
    await db.query('rollback').catch(() => (broken = true));
    throw error;
  } finally {
    db.release(broken);
  }
}

import pg from 'pg';
import { env } from './env.js';

// NUMERIC (coins, prices) comes back as a string by default. Keep it that way:
// coin maths happens in SQL, never in JS floats.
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

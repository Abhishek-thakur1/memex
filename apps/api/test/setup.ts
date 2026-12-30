import { afterAll, beforeAll, beforeEach } from 'vitest';
import { pool } from '../src/db.js';
import { migrate } from '../src/migrate.js';
import { redis } from '../src/redis.js';

beforeAll(async () => {
  await migrate(pool);
});

beforeEach(async () => {
  await Promise.all([
    pool.query('truncate users, otp_codes, refresh_tokens cascade'),
    redis.flushdb(),
  ]);
});

afterAll(async () => {
  await Promise.all([pool.end(), redis.quit()]);
});

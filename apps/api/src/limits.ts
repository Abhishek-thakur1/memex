import { AppError } from './errors.js';
import { redis } from './redis.js';

// Counts and sets the expiry in one step, so a crash in between can't leave a limit on forever.
const HIT = `
local n = redis.call('INCR', KEYS[1])
if n == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
return { n, redis.call('TTL', KEYS[1]) }`;

const wait = (seconds: number): string => {
  if (seconds < 60) return seconds === 1 ? '1 second' : `${seconds} seconds`;
  const minutes = Math.ceil(seconds / 60);
  return minutes === 1 ? '1 minute' : `${minutes} minutes`;
};

/** Counts one use of `key`. More than `max` in `seconds` is a 429. */
export async function limit(key: string, max: number, seconds: number): Promise<void> {
  const [count, left] = (await redis.eval(HIT, 1, `limit:${key}`, seconds)) as [number, number];
  if (count <= max) return;
  throw new AppError(
    429,
    'RATE_LIMITED',
    `Too many tries. Wait ${wait(Math.max(1, left))} and try again.`,
  );
}

export const clearLimit = (key: string): Promise<number> => redis.del(`limit:${key}`);

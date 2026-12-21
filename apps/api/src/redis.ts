import { Redis } from 'ioredis';
import { env } from './env.js';

// maxRetriesPerRequest: null is required by BullMQ for its blocking connections.
export function createRedis(): Redis {
  return new Redis(env.REDIS_URL, { maxRetriesPerRequest: null });
}

export const redis = createRedis();

export async function pingRedis(): Promise<boolean> {
  try {
    return (await redis.ping()) === 'PONG';
  } catch {
    return false;
  }
}

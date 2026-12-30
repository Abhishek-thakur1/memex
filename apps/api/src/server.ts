import { buildApp } from './app.js';
import { pool } from './db.js';
import { env } from './env.js';
import { migrate } from './migrate.js';
import { redis } from './redis.js';

const app = await buildApp();

const shutdown = async (signal: string): Promise<void> => {
  app.log.info({ signal }, 'shutting down');
  await app.close();
  await Promise.allSettled([pool.end(), redis.quit()]);
  process.exit(0);
};
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));

const added = await migrate(pool);
if (added.length > 0) app.log.info({ added }, 'database migrated');

await app.listen({ host: '0.0.0.0', port: env.PORT });

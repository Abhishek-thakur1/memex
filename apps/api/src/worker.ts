import { Queue, Worker } from 'bullmq';
import { pool } from './db.js';
import { refreshMarket } from './market.js';
import { migrate } from './migrate.js';
import { noteNetWorths } from './portfolio.js';
import { refreshRanking } from './ranking.js';
import { createRedis, redis } from './redis.js';

// Background jobs run here, never inside an API request.
const jobs: Record<string, { pattern: string; run: () => Promise<void> }> = {
  heartbeat: {
    pattern: '* * * * *',
    run: async () => console.log(`[worker] heartbeat ${new Date().toISOString()}`),
  },
  market: { pattern: '* * * * *', run: refreshMarket },
  // On the minute, so the first one of the day takes the snapshots at 00:00 IST.
  ranking: { pattern: '* * * * *', run: refreshRanking },
  'net-worths': { pattern: '*/10 * * * *', run: noteNetWorths },
};

// The API does this too. Whichever starts first goes ahead and the other one waits.
await migrate(pool);

const connection = createRedis();
const maintenance = new Queue('maintenance', { connection });
for (const [name, { pattern }] of Object.entries(jobs)) {
  await maintenance.upsertJobScheduler(
    name,
    { pattern, tz: 'Asia/Kolkata' },
    { name, opts: { removeOnComplete: true, removeOnFail: 50 } },
  );
}

const worker = new Worker('maintenance', (job) => jobs[job.name]?.run() ?? Promise.resolve(), {
  connection,
});
// Only the message: a database error's details can hold a row's values.
worker.on('failed', (job, err) => console.error(`[worker] ${job?.name} failed:`, err.message));
console.log('[worker] ready');

const shutdown = async (): Promise<void> => {
  await worker.close();
  await maintenance.close();
  await Promise.allSettled([connection.quit(), redis.quit(), pool.end()]);
  process.exit(0);
};
process.on('SIGTERM', () => void shutdown());
process.on('SIGINT', () => void shutdown());

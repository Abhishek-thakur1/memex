import { Queue, Worker } from 'bullmq';
import { createRedis } from './redis.js';

// Background jobs run here, never inside an API request.
// Brick 0: one 'maintenance' queue with a heartbeat every minute, to prove the
// worker, Redis and scheduling all work. Moderation, push and AI queues arrive later.
const connection = createRedis();

const maintenance = new Queue('maintenance', { connection });
await maintenance.upsertJobScheduler('heartbeat', { every: 60_000 }, { name: 'heartbeat' });

const worker = new Worker(
  'maintenance',
  async (job) => {
    if (job.name === 'heartbeat') console.log(`[worker] heartbeat ${new Date().toISOString()}`);
  },
  { connection },
);

worker.on('failed', (job, err) => console.error(`[worker] ${job?.name} failed:`, err.message));
console.log('[worker] ready');

const shutdown = async (): Promise<void> => {
  await worker.close();
  await maintenance.close();
  await connection.quit();
  process.exit(0);
};
process.on('SIGTERM', () => void shutdown());
process.on('SIGINT', () => void shutdown());

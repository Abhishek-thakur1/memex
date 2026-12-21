import type { FastifyInstance } from 'fastify';
import { HealthResponse } from '@memex/shared';
import { pingDb } from '../db.js';
import { pingRedis } from '../redis.js';

// A dependency that hangs counts as down after 1.5 s, so the check always answers.
const within = (p: Promise<boolean>, ms = 1500): Promise<boolean> =>
  Promise.race([p, new Promise<boolean>((r) => setTimeout(() => r(false), ms))]);

export async function healthRoutes(app: FastifyInstance): Promise<void> {
  // Public liveness + readiness check. 503 if a dependency is down,
  // so Docker, uptime monitors and you can all tell at a glance.
  app.get('/health', async (_req, reply) => {
    const [db, redis] = await Promise.all([within(pingDb()), within(pingRedis())]);
    const ok = db && redis;
    const body = HealthResponse.parse({
      status: ok ? 'ok' : 'degraded',
      db: db ? 'ok' : 'down',
      redis: redis ? 'ok' : 'down',
      time: new Date().toISOString(),
    });
    return reply.code(ok ? 200 : 503).send(body);
  });
}

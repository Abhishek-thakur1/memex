import Fastify, { type FastifyInstance } from 'fastify';
import { env, isProd } from './env.js';
import { healthRoutes } from './routes/health.js';

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      level: env.LOG_LEVEL,
      // Never log tokens or one-time codes.
      redact: ['req.headers.authorization', 'req.body.code', 'req.body.refreshToken'],
      ...(isProd ? {} : { transport: { target: 'pino-pretty' } }),
    },
    trustProxy: true, // behind Caddy
  });

  // One error shape for the whole API: { error: { code, message } }
  app.setErrorHandler((err: Error & { statusCode?: number; code?: string }, req, reply) => {
    const status = err.statusCode ?? 500;
    if (status >= 500) req.log.error(err);
    return reply.code(status).send({
      error: {
        code: err.code ?? (status >= 500 ? 'INTERNAL' : 'BAD_REQUEST'),
        message: status >= 500 ? 'Something went wrong' : err.message,
      },
    });
  });

  app.setNotFoundHandler((_req, reply) =>
    reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Route not found' } }),
  );

  await app.register(healthRoutes, { prefix: '/v1' });
  return app;
}

import Fastify, { type FastifyInstance } from 'fastify';
import { ErrorResponse } from '@memex/shared';
import { env, isProd } from './env.js';
import { AppError } from './errors.js';
import { authRoutes } from './routes/auth.js';
import { healthRoutes } from './routes/health.js';
import { meRoutes } from './routes/me.js';
import { memeRoutes } from './routes/memes.js';
import { portfolioRoutes } from './routes/portfolio.js';
import { staticRoutes } from './routes/static.js';
import { tradeRoutes } from './routes/trades.js';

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

  app.decorateRequest('userId', '');

  // One error shape for the whole API: { error: { code, message } }
  app.setErrorHandler((err: Error & { statusCode?: number; code?: string }, req, reply) => {
    const status = err.statusCode ?? 500;
    // Only errors written for the client may explain a 5xx. The rest stay in the log.
    const shown = err instanceof AppError || status < 500;
    if (!shown) {
      // Not the whole error: Postgres puts the row's values, such as an email, in `detail`.
      req.log.error({ name: err.name, code: err.code, stack: err.stack }, 'request failed');
    }
    const body: ErrorResponse = {
      error: {
        code: shown ? (err.code ?? 'BAD_REQUEST') : 'INTERNAL',
        message: shown ? err.message : 'Something went wrong',
      },
    };
    return reply.code(status).send(ErrorResponse.parse(body));
  });

  app.setNotFoundHandler((_req, reply) =>
    reply
      .code(404)
      .send(ErrorResponse.parse({ error: { code: 'NOT_FOUND', message: 'Route not found' } })),
  );

  await app.register(healthRoutes, { prefix: '/v1' });
  await app.register(authRoutes, { prefix: '/v1' });
  await app.register(meRoutes, { prefix: '/v1' });
  await app.register(memeRoutes, { prefix: '/v1' });
  await app.register(tradeRoutes, { prefix: '/v1' });
  await app.register(portfolioRoutes, { prefix: '/v1' });
  await app.register(staticRoutes, { prefix: '/v1' });
  return app;
}

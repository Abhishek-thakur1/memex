import type { FastifyInstance } from 'fastify';
import { LeaderboardQuery } from '@memex/shared';
import { authenticate, authenticateIfSignedIn } from '../auth/tokens.js';
import { parse } from '../errors.js';
import { getPortfolio } from '../portfolio.js';
import { getRanking } from '../ranking.js';

export async function portfolioRoutes(app: FastifyInstance): Promise<void> {
  app.get('/me/portfolio', { preHandler: authenticate }, (req) => getPortfolio(req.userId));

  // Public. Signed in, you also get your own rank.
  app.get('/leaderboard', { preHandler: authenticateIfSignedIn }, (req) =>
    getRanking(parse(LeaderboardQuery, req.query).period, req.userId || null),
  );
}

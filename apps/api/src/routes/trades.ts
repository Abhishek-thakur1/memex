import type { FastifyInstance } from 'fastify';
import { QuoteQuery, TradeOrder, TradesQuery } from '@memex/shared';
import { authenticate } from '../auth/tokens.js';
import { parse } from '../errors.js';
import { limit } from '../limits.js';
import { getQuote, listTrades, placeTrade } from '../trading.js';
import { memeId } from './memes.js';

export async function tradeRoutes(app: FastifyInstance): Promise<void> {
  app.get('/memes/:id/quote', async (req) => {
    const { side, shares } = parse(QuoteQuery, req.query);
    return getQuote(memeId(req.params), side, shares);
  });

  app.post('/trades', { preHandler: authenticate }, async (req) => {
    await limit(`trade:${req.userId}`, 30, 60);
    return placeTrade(req.userId, parse(TradeOrder, req.body));
  });

  app.get('/me/trades', { preHandler: authenticate }, (req) =>
    listTrades(req.userId, parse(TradesQuery, req.query).cursor),
  );
}

import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { HistoryQuery, LikeResponse, MemesQuery } from '@memex/shared';
import { authenticate, authenticateIfSignedIn } from '../auth/tokens.js';
import { parse } from '../errors.js';
import { limit } from '../limits.js';
import { getHistory, getMeme, listMemes, setLike, unavailable } from '../market.js';

/** An id that can't exist is a meme that doesn't. */
export function memeId(params: unknown): string {
  const id = z.object({ id: z.uuid() }).safeParse(params);
  if (!id.success) throw unavailable();
  return id.data.id;
}

export async function memeRoutes(app: FastifyInstance): Promise<void> {
  // Reading is public. Signed in, you also get your own like and shares.
  const reader = { preHandler: authenticateIfSignedIn };
  app.get('/memes', reader, async (req) => {
    const { sort, cursor } = parse(MemesQuery, req.query);
    return listMemes(sort, cursor, req.userId || null);
  });
  app.get('/memes/:id', reader, (req) => getMeme(memeId(req.params), req.userId || null));
  app.get('/memes/:id/history', async (req) =>
    getHistory(memeId(req.params), parse(HistoryQuery, req.query).range),
  );

  const like = (liked: boolean) => ({
    method: liked ? ('PUT' as const) : ('DELETE' as const),
    url: '/memes/:id/like',
    preHandler: authenticate,
    handler: async (req: Parameters<typeof authenticate>[0]) => {
      await limit(`like:${req.userId}`, 60, 60);
      return LikeResponse.parse(await setLike(memeId(req.params), req.userId, liked));
    },
  });
  app.route(like(true));
  app.route(like(false));
}

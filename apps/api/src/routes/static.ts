import { readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import type { FastifyInstance } from 'fastify';
import { AppError } from '../errors.js';

const DIR = new URL('../../seed/images/', import.meta.url);

/** Public: the seed memes' pictures, until pictures move to S3 in brick 5. */
export async function staticRoutes(app: FastifyInstance): Promise<void> {
  // Only names from this list are ever opened, so a request can't reach any other file.
  const files = new Set(readdirSync(DIR).filter((f) => f.endsWith('.png')));
  app.get<{ Params: { file: string } }>('/static/memes/:file', async (req, reply) => {
    const { file } = req.params;
    if (!files.has(file)) throw new AppError(404, 'NOT_FOUND', 'Picture not found.');
    return reply
      .header('cache-control', 'public, max-age=604800')
      .type('image/png')
      .send(await readFile(new URL(file, DIR)));
  });
}

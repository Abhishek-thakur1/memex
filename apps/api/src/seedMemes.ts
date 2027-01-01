import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import { transaction } from './db.js';

const SeedMemes = z.array(
  z.object({ slug: z.string().regex(/^[a-z0-9-]+$/), title: z.string().min(1).max(120) }),
);

/** The same slug always gives the same id, so a second run finds the meme already there. */
function idOf(slug: string): string {
  const h = createHash('sha256').update(`memex-seed:${slug}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-8${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/**
 * Lists the starter memes under @memex, each at supply 0. Safe to run again at any time: it only
 * ever inserts, so a meme that exists keeps its title, status, supply, holders and price.
 */
export async function seedMemes(): Promise<{ added: number; skipped: number }> {
  const file = new URL('../seed/memes.json', import.meta.url);
  const memes = SeedMemes.parse(JSON.parse(await readFile(file, 'utf8')));
  return transaction(async (db) => {
    // .invalid never gets mail, and the sign-in route refuses this account as well.
    await db.query(
      `insert into users (email, username, avatar_color, coins, is_house)
       values ('house@memex.invalid', 'memex', 'violet', 0, true) on conflict do nothing`,
    );
    const house = await db.query<{ id: string }>(
      "select id from users where username = 'memex' and is_house",
    );
    const owner = house.rows[0]?.id;
    if (!owner) throw new Error('The name @memex belongs to someone else');
    // A second apart, so New keeps the order of the file.
    const { rowCount } = await db.query(
      `insert into memes (id, creator_id, title, image_url, status, created_at)
       select m.id, $1, m.title, '/v1/static/memes/' || m.slug || '.png', 'live',
              now() - m.place * interval '1 second'
       from unnest($2::uuid[], $3::text[], $4::text[]) with ordinality as m(id, slug, title, place)
       on conflict (id) do nothing`,
      [owner, memes.map((m) => idOf(m.slug)), memes.map((m) => m.slug), memes.map((m) => m.title)],
    );
    const added = rowCount ?? 0;
    return { added, skipped: memes.length - added };
  });
}

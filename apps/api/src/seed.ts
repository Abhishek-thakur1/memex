import { pool } from './db.js';
import { migrate } from './migrate.js';
import { seedMemes } from './seedMemes.js';

// npm run seed, or on the server: docker compose exec api node dist/seed.js
try {
  await migrate(pool);
  const { added, skipped } = await seedMemes();
  console.log(`Seed memes: ${added} added, ${skipped} already there`);
} finally {
  await pool.end();
}

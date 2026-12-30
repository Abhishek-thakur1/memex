import type { FastifyInstance } from 'fastify';
import { Me, MeUpdateRequest, NameCheck, NameCheckQuery, TERMS_VERSION, User } from '@memex/shared';
import { authenticate, unauthenticated } from '../auth/tokens.js';
import { pool, transaction } from '../db.js';
import { AppError, parse } from '../errors.js';
import { limit } from '../limits.js';
import { toUser, USER_COLUMNS, type UserRow } from '../users.js';

/** Names that would look official. */
const RESERVED = ['admin', 'administrator', 'memex', 'moderator', 'official', 'support', 'system'];

const taken = () => new AppError(409, 'USERNAME_TAKEN', 'That name is taken. Pick another.');

export async function meRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', authenticate);

  app.get('/me', async (req) => {
    const { rows } = await pool.query<UserRow>(
      `select ${USER_COLUMNS} from users where id = $1 and deleted_at is null`,
      [req.userId],
    );
    if (!rows[0]) throw unauthenticated();
    return Me.parse(toUser(rows[0]));
  });

  app.patch('/me', async (req) => {
    const body = parse(MeUpdateRequest, req.body);
    if (body.username !== undefined && RESERVED.includes(body.username)) throw taken();
    return transaction(async (db) => {
      const current = await db.query<{ username: string | null }>(
        'select username from users where id = $1 and deleted_at is null for update',
        [req.userId],
      );
      if (!current.rows[0]) throw unauthenticated();
      const setup = current.rows[0].username === null && body.username !== undefined;
      if (setup && !(body.isAdult && body.acceptedTerms)) {
        throw new AppError(
          400,
          'CONSENT_REQUIRED',
          'Confirm that you’re 18 or older and agree to the Terms.',
        );
      }
      try {
        const { rows } = await db.query<UserRow>(
          `update users set
             username = coalesce($2, username),
             avatar_color = coalesce($3, avatar_color),
             adult_confirmed_at = case when $4 then now() else adult_confirmed_at end,
             terms_accepted_at = case when $4 then now() else terms_accepted_at end,
             terms_version = case when $4 then $5 else terms_version end
           where id = $1 returning ${USER_COLUMNS}`,
          [req.userId, body.username ?? null, body.avatarColor ?? null, setup, TERMS_VERSION],
        );
        if (!rows[0]) throw unauthenticated();
        return User.parse(toUser(rows[0]));
      } catch (error) {
        // 23505: someone else has this username. The database decides, so two people can't race.
        if ((error as { code?: string }).code === '23505') throw taken();
        throw error;
      }
    });
  });

  app.get('/users/name-check', async (req) => {
    await limit(`name-check:${req.userId}`, 30, 60);
    const { username } = parse(NameCheckQuery, req.query);
    const base = username.slice(0, 17);
    const options = [
      username,
      ...Array.from({ length: 20 }, (_, i) => `${base}_${String(i + 1).padStart(2, '0')}`),
    ];
    const { rows } = await pool.query<{ username: string }>(
      'select username from users where username = any($1) and id <> $2',
      [options, req.userId],
    );
    const used = new Set([...RESERVED, ...rows.map((r) => r.username)]);
    const available = !used.has(username);
    return NameCheck.parse({
      available,
      suggestion: available ? null : (options.find((name) => !used.has(name)) ?? null),
    });
  });
}

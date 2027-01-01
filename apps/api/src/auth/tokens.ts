import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { FastifyRequest } from 'fastify';
import { jwtVerify, SignJWT } from 'jose';
import type pg from 'pg';
import type { Tokens } from '@memex/shared';
import { transaction } from '../db.js';
import { env } from '../env.js';
import { AppError } from '../errors.js';

const secret = new TextEncoder().encode(env.JWT_SECRET);
/** How long a swapped refresh token still works, in case the answer never reached the phone. */
const GRACE = '30 seconds';

// A refresh token is 256 random bits, so a plain hash is enough: there is nothing to guess.
const hash = (token: string): Buffer => createHash('sha256').update(token).digest();

export const accessToken = (userId: string): Promise<string> =>
  new SignJWT()
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime('15m')
    .sign(secret);

async function issue(db: pg.PoolClient, userId: string, familyId: string) {
  const refreshToken = randomBytes(32).toString('base64url');
  const { rows } = await db.query<{ id: string }>(
    `insert into refresh_tokens (user_id, family_id, token_hash, expires_at)
     values ($1, $2, $3, now() + interval '30 days') returning id`,
    [userId, familyId, hash(refreshToken)],
  );
  return { id: rows[0]?.id, tokens: { accessToken: await accessToken(userId), refreshToken } };
}

/** The first tokens of a sign-in. */
export const startFamily = async (db: pg.PoolClient, userId: string): Promise<Tokens> =>
  (await issue(db, userId, randomUUID())).tokens;

const revokeFamily = (db: pg.PoolClient, familyId: string) =>
  db.query(
    'update refresh_tokens set revoked_at = now() where family_id = $1 and revoked_at is null',
    [familyId],
  );

/** Finds the token's family and holds it until the transaction ends, so nothing races on it. */
async function lockFamily(db: pg.PoolClient, token: string): Promise<string | null> {
  const { rows } = await db.query<{ family_id: string }>(
    'select family_id from refresh_tokens where token_hash = $1',
    [hash(token)],
  );
  const family = rows[0]?.family_id;
  if (!family) return null;
  await db.query('select pg_advisory_xact_lock(hashtextextended($1, 0))', [family]);
  return family;
}

type State = { id: string; user_id: string; state: 'good' | 'grace' | 'reused' | 'ended' };

/**
 * Swaps a refresh token for new ones. A token that was swapped before is either a phone that
 * missed the answer (within the grace time: it gets another pair) or a stolen copy (later: the
 * whole sign-in ends, for both of them).
 */
export async function refresh(token: string): Promise<Tokens> {
  // Returns null instead of throwing, so that ending the family is saved and not rolled back.
  const tokens = await transaction(async (db) => {
    const family = await lockFamily(db, token);
    if (!family) return null;
    const { rows } = await db.query<State>(
      `select t.id, t.user_id,
         case
           when u.deleted_at is not null or t.expires_at <= now() then 'ended'
           when t.revoked_at is null then 'good'
           -- Signing out leaves no live token in the family, and then there is no grace either.
           when t.replaced_by is not null
             and t.revoked_at > clock_timestamp() - $2::interval
             and exists (select 1 from refresh_tokens live
                         where live.family_id = t.family_id
                           and live.revoked_at is null and live.expires_at > now()) then 'grace'
           else 'reused'
         end as state
       from refresh_tokens t join users u on u.id = t.user_id
       where t.token_hash = $1`,
      [hash(token), GRACE],
    );
    const found = rows[0];
    if (!found || found.state === 'ended') return null;
    if (found.state === 'reused') {
      await revokeFamily(db, family);
      return null;
    }
    const next = await issue(db, found.user_id, family);
    // In the grace time the old token keeps its first swap time, so the 30 seconds never restart.
    if (found.state === 'good') {
      await db.query(
        'update refresh_tokens set revoked_at = clock_timestamp(), replaced_by = $2 where id = $1',
        [found.id, next.id],
      );
    }
    return next.tokens;
  });
  if (!tokens) throw new AppError(401, 'SESSION_ENDED', 'You’ve been signed out. Sign in again.');
  return tokens;
}

/** Ends the sign-in this token belongs to. An unknown token is already signed out. */
export const logout = (token: string): Promise<void> =>
  transaction(async (db) => {
    const family = await lockFamily(db, token);
    if (family) await revokeFamily(db, family);
  });

export const unauthenticated = () => new AppError(401, 'UNAUTHENTICATED', 'Sign in to keep going.');

/** preHandler for every route that needs an account. Sets request.userId. */
export async function authenticate(request: FastifyRequest): Promise<void> {
  const token = /^Bearer (.+)$/.exec(request.headers.authorization ?? '')?.[1];
  if (!token) throw unauthenticated();
  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ['HS256'],
      requiredClaims: ['sub', 'exp'],
    });
    request.userId = payload.sub ?? '';
  } catch {
    throw unauthenticated();
  }
}

/** For public routes that add something for you. A token that is sent must still be good. */
export async function authenticateIfSignedIn(request: FastifyRequest): Promise<void> {
  if (request.headers.authorization !== undefined) await authenticate(request);
}

declare module 'fastify' {
  interface FastifyRequest {
    /** Set by `authenticate`; empty on public routes. */
    userId: string;
  }
}

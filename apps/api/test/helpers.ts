import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { vi } from 'vitest';
import { OtpVerifyResponse } from '@memex/shared';
import { accessToken } from '../src/auth/tokens.js';
import { sendCode } from '../src/mail.js';
import { pool } from '../src/db.js';
import { redis } from '../src/redis.js';

export const EMAIL = 'trader@example.com';

export const post = (app: FastifyInstance, path: string, body: object, ip = '10.0.0.1') =>
  app.inject({ method: 'POST', url: `/v1${path}`, payload: body, remoteAddress: ip });

/** The code in the last email. Files that use it replace mail.js with a mock. */
export const lastCode = (): string => vi.mocked(sendCode).mock.lastCall?.[1] ?? '';
export const otherThan = (code: string): string => (code === '111111' ? '222222' : '111111');

export async function signIn(app: FastifyInstance, email = EMAIL) {
  await redis.flushdb(); // Not a test of the limits.
  await post(app, '/auth/otp/request', { email });
  const res = await post(app, '/auth/otp/verify', { email, code: lastCode() });
  return OtpVerifyResponse.parse(res.json());
}

/** A trader with a name and 10,000 coins, straight into the database. */
export async function addTrader(username: string) {
  const { rows } = await pool.query<{ id: string }>(
    `insert into users (email, username, adult_confirmed_at, terms_accepted_at, terms_version)
     values ($1, $2, now(), now(), 'test') returning id`,
    [`${username}@example.com`, username],
  );
  const id = rows[0]?.id ?? '';
  return { id, username, token: await accessToken(id) };
}
export type Trader = Awaited<ReturnType<typeof addTrader>>;

export async function addMeme(creatorId: string, title = 'A meme', status = 'live') {
  const { rows } = await pool.query<{ id: string }>(
    `insert into memes (creator_id, title, image_url, status) values ($1, $2, '/x.png', $3)
     returning id`,
    [creatorId, title, status],
  );
  return rows[0]?.id ?? '';
}

export const as = (
  app: FastifyInstance,
  who: { token: string } | null,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  path: string,
  payload?: object,
) =>
  app.inject({
    method,
    url: `/v1${path}`,
    headers: who ? { authorization: `Bearer ${who.token}` } : {},
    ...(payload ? { payload } : {}),
  });

/** POST /v1/trades with no limit on the price, unless `more` sets one. */
export const trade = (
  app: FastifyInstance,
  who: Trader,
  side: 'buy' | 'sell',
  memeId: string,
  shares: number,
  more: object = {},
) =>
  as(app, who, 'POST', '/trades', {
    memeId,
    side,
    shares,
    ...(side === 'buy' ? { maxAmount: 1e12 } : { minAmount: 0 }),
    idempotencyKey: randomUUID(),
    ...more,
  });

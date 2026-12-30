import type { FastifyInstance } from 'fastify';
import { vi } from 'vitest';
import { OtpVerifyResponse } from '@memex/shared';
import { sendCode } from '../src/mail.js';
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

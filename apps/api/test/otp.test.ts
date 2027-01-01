import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../src/app.js';
import { pool } from '../src/db.js';
import { sendCode } from '../src/mail.js';
import { redis } from '../src/redis.js';
import { EMAIL, lastCode, otherThan, post } from './helpers.js';

vi.mock('../src/mail.js', () => ({ sendCode: vi.fn(() => Promise.resolve()) }));
const app = await buildApp();
const request = (email = EMAIL, ip?: string) => post(app, '/auth/otp/request', { email }, ip);
const verify = (code: string, email = EMAIL) => post(app, '/auth/otp/verify', { email, code });

/** Ends the 30 second wait for everyone, and leaves the hourly limits alone. */
const skipWait = async () => {
  const keys = await redis.keys('limit:otp:soon:*');
  if (keys.length) await redis.del(keys);
};

beforeEach(() => void vi.mocked(sendCode).mockClear());

describe('asking for a code', () => {
  it('emails six digits and stores only a hash', async () => {
    const res = await request('Trader@Example.com');
    expect([res.statusCode, res.json()]).toEqual([200, { resendInSeconds: 30 }]);
    expect(lastCode()).toMatch(/^\d{6}$/);
    const { rows } = await pool.query('select * from otp_codes');
    expect(rows).toHaveLength(1);
    expect(rows[0].email).toBe(EMAIL);
    expect(rows[0].code_hash).toHaveLength(32);
    expect(JSON.stringify(rows[0])).not.toContain(lastCode());
  });

  it('answers the same whether or not the account exists', async () => {
    await pool.query('insert into users (email) values ($1)', [EMAIL]);
    const [known, unknown] = [await request(), await request('nobody@example.com')];
    expect(unknown.statusCode).toBe(known.statusCode);
    expect(unknown.body).toBe(known.body);
  });

  it('refuses something that is not an email', async () => {
    const res = await request('nope');
    expect(res.statusCode).toBe(400);
    expect(res.json().error).toEqual({
      code: 'INVALID_REQUEST',
      message: 'Enter a valid email address.',
    });
  });

  it('cancels the code but keeps the 30 second wait when the email cannot be sent', async () => {
    vi.mocked(sendCode).mockRejectedValueOnce(new Error('550 trader@example.com'));
    const res = await request();
    expect([res.statusCode, res.json().error.code]).toEqual([503, 'MAIL_FAILED']);
    expect((await verify(lastCode())).json().error.code).toBe('CODE_EXPIRED');
    expect((await request()).statusCode).toBe(429);
    await skipWait();
    expect((await request()).statusCode).toBe(200);
  });
});

describe('rate limits', () => {
  it('allows one code per email every 30 seconds', async () => {
    await request();
    const res = await request(EMAIL, '10.0.0.2');
    expect([res.statusCode, res.json().error.code]).toEqual([429, 'RATE_LIMITED']);
    expect(res.json().error.message).toMatch(/Wait \d+ seconds/);
    expect(sendCode).toHaveBeenCalledTimes(1);
  });

  it('allows five codes per email every hour', async () => {
    for (let i = 0; i < 5; i++) {
      expect((await request(EMAIL, `10.0.1.${i}`)).statusCode).toBe(200);
      await skipWait();
    }
    expect((await request(EMAIL, '10.0.1.9')).statusCode).toBe(429);
  });

  it('does not count emails that failed to send towards the hour', async () => {
    const hourly = async () => {
      const keys = (await redis.keys('limit:otp:*')).filter((k) => !k.includes(':soon:'));
      return Promise.all(keys.sort().map(async (k) => [await redis.get(k), await redis.ttl(k)]));
    };
    await request();
    await skipWait();
    for (let i = 0; i < 6; i++) {
      vi.mocked(sendCode).mockRejectedValueOnce(new Error('421 try later'));
      expect((await request()).statusCode).toBe(503);
      await skipWait();
    }
    // One for the email and one for the IP address: only the first request counts, and both still end.
    const left = await hourly();
    expect(left.map(([count]) => count)).toEqual(['1', '1']);
    for (const [, ttl] of left) expect(ttl).toBeGreaterThan(0);

    for (let i = 0; i < 4; i++) {
      expect((await request()).statusCode).toBe(200);
      await skipWait();
    }
    expect((await request()).statusCode).toBe(429);
  });

  it('allows 100 codes per IP address every hour', async () => {
    for (let i = 0; i < 100; i++) {
      expect((await request(`t${i}@example.com`)).statusCode).toBe(200);
    }
    expect((await request('t100@example.com')).statusCode).toBe(429);
    expect((await request('t100@example.com', '10.0.0.2')).statusCode).toBe(200);
  });
});

describe('checking a code', () => {
  it('creates the account the first time and signs in to it after that', async () => {
    await request();
    const first = (await verify(lastCode())).json();
    expect(first).toMatchObject({ isNew: true, user: { username: null, avatarColor: 'violet' } });
    await redis.flushdb();
    await request();
    const second = (await verify(lastCode())).json();
    expect(second).toMatchObject({ isNew: false, user: { id: first.user.id } });
    const { rows } = await pool.query('select coins from users');
    expect(rows).toEqual([{ coins: 10_000_000 }]);
  });

  it('works once, even when sent twice at the same time', async () => {
    await request();
    const all = await Promise.all([verify(lastCode()), verify(lastCode())]);
    expect(all.map((r) => r.statusCode).sort()).toEqual([200, 400]);
  });

  it('locks after five wrong tries, even for the right code', async () => {
    await request();
    const codes = [];
    for (let i = 0; i < 5; i++) codes.push((await verify(otherThan(lastCode()))).json().error.code);
    expect(codes).toEqual([...Array(4).fill('WRONG_CODE'), 'TOO_MANY_ATTEMPTS']);
    const res = await verify(lastCode());
    expect([res.statusCode, res.json().error.code]).toEqual([400, 'TOO_MANY_ATTEMPTS']);
  });

  it('counts guesses that arrive together', async () => {
    await request();
    const bad = otherThan(lastCode());
    await Promise.all(Array.from({ length: 12 }, () => verify(bad)));
    const { rows } = await pool.query('select attempts from otp_codes');
    expect(rows).toEqual([{ attempts: 5 }]);
  });

  it('refuses an expired code', async () => {
    await request();
    await pool.query("update otp_codes set expires_at = now() - interval '1 second'");
    expect((await verify(lastCode())).json().error.code).toBe('CODE_EXPIRED');
  });

  it('accepts only the newest code', async () => {
    await request();
    const old = lastCode();
    await redis.flushdb();
    await request();
    if (old !== lastCode()) expect((await verify(old)).json().error.code).toBe('WRONG_CODE');
    expect((await verify(lastCode())).statusCode).toBe(200);
  });
});

describe('Play review login', () => {
  const REVIEWER = 'review@example.com';

  it('signs in with the fixed code and sends no email', async () => {
    expect((await request(REVIEWER)).json()).toEqual({ resendInSeconds: 30 });
    expect(sendCode).not.toHaveBeenCalled();
    expect((await verify('424242', REVIEWER)).statusCode).toBe(200);
  });

  it('does not accept the fixed code for anyone else', async () => {
    expect((await verify('424242')).statusCode).toBe(400);
  });

  it('stops guesses after ten an hour', async () => {
    for (let i = 0; i < 10; i++) await verify('000000', REVIEWER);
    expect((await verify('424242', REVIEWER)).statusCode).toBe(429);
  });
});

it('never signs anyone in to the house account', async () => {
  const house = 'house@memex.invalid';
  await pool.query("insert into users (email, username, is_house) values ($1, 'memex', true)", [
    house,
  ]);
  await request(house);
  expect((await verify(lastCode(), house)).statusCode).toBe(403);
});

import { SignJWT } from 'jose';
import { describe, expect, it, vi } from 'vitest';
import { TERMS_VERSION } from '@memex/shared';
import { buildApp } from '../src/app.js';
import { pool } from '../src/db.js';
import { signIn } from './helpers.js';

vi.mock('../src/mail.js', () => ({ sendCode: vi.fn(() => Promise.resolve()) }));
const app = await buildApp();
const call = (token: string, method: 'GET' | 'PATCH', url: string, payload?: object) =>
  app.inject({
    method,
    url: `/v1${url}`,
    headers: { authorization: `Bearer ${token}` },
    ...(payload ? { payload } : {}),
  });
const SETUP = { username: 'abhi_trades', avatarColor: 'green', isAdult: true, acceptedTerms: true };

describe('the access token', () => {
  const sign = (secret: string, expires: string) =>
    new SignJWT()
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject('00000000-0000-4000-8000-000000000000')
      .setExpirationTime(expires)
      .sign(new TextEncoder().encode(secret));

  it('is needed, must be ours and must not have expired', async () => {
    const ours = process.env.JWT_SECRET ?? '';
    for (const token of [
      '',
      'junk',
      await sign('x'.repeat(40), '15m'),
      await sign(ours, '-1s'),
      await sign(ours, '15m'), // Ours, but the account does not exist.
    ]) {
      const res = await call(token, 'GET', '/me');
      expect([res.statusCode, res.json().error.code]).toEqual([401, 'UNAUTHENTICATED']);
    }
  });
});

describe('me', () => {
  it('starts with 10,000 coins and no name, and never sends the email back', async () => {
    const { accessToken, user } = await signIn(app);
    const res = await call(accessToken, 'GET', '/me');
    expect(res.json()).toEqual({
      ...user,
      username: null,
      avatarColor: 'violet',
      coins: 10_000_000,
    });
  });

  it('saves the setup screen, with the version of the Terms', async () => {
    const { accessToken } = await signIn(app);
    const res = await call(accessToken, 'PATCH', '/me', SETUP);
    expect(res.json()).toMatchObject({ username: 'abhi_trades', avatarColor: 'green' });
    const { rows } = await pool.query('select * from users');
    expect(rows[0].terms_version).toBe(TERMS_VERSION);
    expect(rows[0].terms_accepted_at).toBeInstanceOf(Date);
    expect(rows[0].adult_confirmed_at).toBeInstanceOf(Date);
  });

  it('needs both ticks for the first name, and not for later edits', async () => {
    const { accessToken } = await signIn(app);
    const without = await call(accessToken, 'PATCH', '/me', { ...SETUP, isAdult: undefined });
    expect([without.statusCode, without.json().error.code]).toEqual([400, 'CONSENT_REQUIRED']);
    await call(accessToken, 'PATCH', '/me', SETUP);
    const before = await pool.query('select terms_accepted_at from users');
    const edit = await call(accessToken, 'PATCH', '/me', { username: 'new_name' });
    expect(edit.json()).toMatchObject({ username: 'new_name', avatarColor: 'green' });
    const after = await pool.query('select terms_accepted_at from users');
    expect(after.rows).toEqual(before.rows);
  });

  it('refuses names that are taken, reserved or badly formed', async () => {
    const a = await signIn(app);
    const b = await signIn(app, 'other@example.com');
    await call(a.accessToken, 'PATCH', '/me', SETUP);
    const statuses = [];
    for (const username of ['abhi_trades', 'admin', 'Abhi', 'ab', 'a b c', 'x'.repeat(21)]) {
      const res = await call(b.accessToken, 'PATCH', '/me', { ...SETUP, username });
      statuses.push(res.statusCode);
    }
    expect(statuses).toEqual([409, 409, 400, 400, 400, 400]);
  });
});

describe('name check', () => {
  const check = (token: string, name: string) =>
    call(token, 'GET', `/users/name-check?username=${name}`);

  it('says whether a name is free and suggests one that is', async () => {
    const a = await signIn(app);
    const b = await signIn(app, 'other@example.com');
    await call(a.accessToken, 'PATCH', '/me', SETUP);
    const free = { available: true, suggestion: null };
    expect((await check(b.accessToken, 'someone_new')).json()).toEqual(free);
    expect((await check(b.accessToken, 'abhi_trades')).json()).toEqual({
      available: false,
      suggestion: 'abhi_trades_01',
    });
    expect((await check(b.accessToken, 'admin')).json().available).toBe(false);
    // Your own name is free to you.
    expect((await check(a.accessToken, 'abhi_trades')).json()).toEqual(free);
  });

  it('allows 30 checks a minute for each user', async () => {
    const a = await signIn(app);
    const b = await signIn(app, 'other@example.com');
    const codes = await Promise.all(
      Array.from({ length: 31 }, async () => (await check(a.accessToken, 'someone')).statusCode),
    );
    expect(codes.filter((c) => c === 200)).toHaveLength(30);
    expect(codes.filter((c) => c === 429)).toHaveLength(1);
    expect((await check(b.accessToken, 'someone')).statusCode).toBe(200);
  });

  it('needs an account', async () => {
    expect((await check('', 'someone')).statusCode).toBe(401);
  });
});

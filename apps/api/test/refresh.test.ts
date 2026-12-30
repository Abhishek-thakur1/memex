import { describe, expect, it, vi } from 'vitest';
import { buildApp } from '../src/app.js';
import { pool } from '../src/db.js';
import { post, signIn } from './helpers.js';

vi.mock('../src/mail.js', () => ({ sendCode: vi.fn(() => Promise.resolve()) }));
const app = await buildApp();
const refresh = (refreshToken: string) => post(app, '/auth/refresh', { refreshToken });
const logout = (refreshToken: string) => post(app, '/auth/logout', { refreshToken });
const me = (accessToken: string) =>
  app.inject({ url: '/v1/me', headers: { authorization: `Bearer ${accessToken}` } });
/** As if every swap so far had happened this much earlier. */
const swapped = (seconds: number) =>
  pool.query('update refresh_tokens set revoked_at = revoked_at - make_interval(secs => $1)', [
    seconds,
  ]);

describe('refresh', () => {
  it('swaps the token for a new pair and stores only hashes', async () => {
    const first = await signIn(app);
    const res = await refresh(first.refreshToken);
    expect(res.statusCode).toBe(200);
    const next = res.json();
    expect(next.refreshToken).not.toBe(first.refreshToken);
    expect((await me(next.accessToken)).json().id).toBe(first.user.id);
    expect((await refresh(next.refreshToken)).statusCode).toBe(200);
    const { rows } = await pool.query('select * from refresh_tokens');
    expect(new Set(rows.map((r) => r.family_id)).size).toBe(1);
    expect(JSON.stringify(rows)).not.toContain(first.refreshToken);
  });

  it('gives another pair when a token comes back within 30 seconds', async () => {
    const first = await signIn(app);
    const lost = (await refresh(first.refreshToken)).json();
    await swapped(25);
    const again = await refresh(first.refreshToken);
    expect(again.statusCode).toBe(200);
    // Same sign-in, and both new tokens work.
    const { rows } = await pool.query('select distinct family_id from refresh_tokens');
    expect(rows).toHaveLength(1);
    expect((await refresh(again.json().refreshToken)).statusCode).toBe(200);
    expect((await refresh(lost.refreshToken)).statusCode).toBe(200);
  });

  it('ends the whole sign-in when a token comes back after 30 seconds', async () => {
    const first = await signIn(app);
    const other = await signIn(app); // Another phone, another family.
    const next = (await refresh(first.refreshToken)).json();
    await swapped(31);
    const reused = await refresh(first.refreshToken);
    expect([reused.statusCode, reused.json().error.code]).toEqual([401, 'SESSION_ENDED']);
    expect((await refresh(next.refreshToken)).statusCode).toBe(401);
    expect((await refresh(other.refreshToken)).statusCode).toBe(200);
  });

  it('does not restart the 30 seconds each time the token comes back', async () => {
    const first = await signIn(app);
    await refresh(first.refreshToken);
    await swapped(20);
    expect((await refresh(first.refreshToken)).statusCode).toBe(200);
    await swapped(11);
    expect((await refresh(first.refreshToken)).statusCode).toBe(401);
  });

  it('answers every one of several refreshes sent together', async () => {
    const { refreshToken } = await signIn(app);
    const all = await Promise.all([1, 2, 3, 4].map(() => refresh(refreshToken)));
    expect(all.map((r) => r.statusCode)).toEqual([200, 200, 200, 200]);
  });

  it('refuses unknown and expired tokens', async () => {
    expect((await refresh('made-up')).statusCode).toBe(401);
    const { refreshToken } = await signIn(app);
    await pool.query("update refresh_tokens set expires_at = now() - interval '1 second'");
    expect((await refresh(refreshToken)).statusCode).toBe(401);
  });
});

describe('logout', () => {
  it('ends the sign-in, with no 30 seconds of grace for swapped tokens', async () => {
    const first = await signIn(app);
    const next = (await refresh(first.refreshToken)).json();
    expect((await logout(next.refreshToken)).json()).toEqual({ ok: true });
    expect((await refresh(next.refreshToken)).statusCode).toBe(401);
    expect((await refresh(first.refreshToken)).statusCode).toBe(401);
  });

  it('is fine with a token it does not know', async () => {
    expect((await logout('made-up')).statusCode).toBe(200);
  });
});

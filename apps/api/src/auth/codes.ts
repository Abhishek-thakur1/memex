import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import type { FastifyBaseLogger } from 'fastify';
import { pool } from '../db.js';
import { env } from '../env.js';
import { AppError } from '../errors.js';
import { clearLimit, giveBack, limit } from '../limits.js';
import { sendCode } from '../mail.js';

export const RESEND_SECONDS = 30;
const MAX_ATTEMPTS = 5;
const HOUR = 3600;

const hmac = (value: string): Buffer => createHmac('sha256', env.OTP_PEPPER).update(value).digest();
const same = (a: string, b: Buffer): boolean => timingSafeEqual(hmac(a), b);

const isReviewer = (email: string): boolean =>
  env.PLAY_REVIEW_EMAIL !== undefined && email === env.PLAY_REVIEW_EMAIL;

const wrong = () =>
  new AppError(400, 'WRONG_CODE', 'That code isn’t right. Check it and try again.');
const expired = () => new AppError(400, 'CODE_EXPIRED', 'That code has expired. Get a new one.');
const locked = () => new AppError(400, 'TOO_MANY_ATTEMPTS', 'Too many wrong codes. Get a new one.');

/** Emails a new code and makes any older one useless. Says nothing about whether you have an account. */
export async function requestCode(
  email: string,
  ip: string,
  log: FastifyBaseLogger,
): Promise<void> {
  // Redis keys show up in monitoring, so they hold a hash instead of the address.
  const who = hmac(email).toString('base64url');
  // Generous, because Indian mobile networks put many people behind one address.
  await limit(`otp:ip:${ip}`, 100, HOUR);
  await limit(`otp:soon:${who}`, 1, RESEND_SECONDS);
  await limit(`otp:hour:${who}`, 5, HOUR);
  if (isReviewer(email)) return;

  const code = String(randomInt(1_000_000)).padStart(6, '0');
  // One statement, so there is never a moment with two codes. Old rows go too: they hold emails.
  await pool.query(
    `with gone as (
       delete from otp_codes where email = $1 or expires_at < now() - interval '1 day'
     )
     insert into otp_codes (email, code_hash, expires_at)
     values ($1, $2, now() + interval '10 minutes')`,
    [email, hmac(code)],
  );
  try {
    await sendCode(email, code);
  } catch (error) {
    // Mail errors quote the address, so only their codes are logged.
    const { code: reason, responseCode } = error as { code?: string; responseCode?: number };
    log.error({ reason, responseCode }, 'could not send a sign-in code');
    await pool.query('delete from otp_codes where email = $1', [email]);
    // Our failure, so it doesn't use up their hour. The 30 seconds stay, so retries can't flood SES.
    await Promise.all([giveBack(`otp:ip:${ip}`), giveBack(`otp:hour:${who}`)]);
    throw new AppError(
      503,
      'MAIL_FAILED',
      `We couldn’t send the email. Try again in ${RESEND_SECONDS} seconds.`,
    );
  }
}

/** Uses up the code, or throws. After this returns, the caller may sign the email in. */
export async function checkCode(email: string, code: string): Promise<void> {
  if (isReviewer(email)) {
    // This code never changes, so guessing it is limited by the hour instead of by the code.
    await limit('otp:review', 10, HOUR);
    if (!same(code, hmac(env.PLAY_REVIEW_CODE ?? ''))) throw wrong();
    await clearLimit('otp:review');
    return;
  }

  // Counting the attempt first, in one statement, means guesses sent together can't slip past.
  const { rows } = await pool.query<{ id: string; code_hash: Buffer; attempts: number }>(
    `update otp_codes set attempts = attempts + 1
     where id = (select id from otp_codes where email = $1 order by id desc limit 1)
       and consumed_at is null and expires_at > now() and attempts < $2
     returning id, code_hash, attempts`,
    [email, MAX_ATTEMPTS],
  );
  const row = rows[0];
  if (!row) {
    const dead = await pool.query(
      `select 1 from otp_codes
       where email = $1 and attempts >= $2 and consumed_at is null and expires_at > now()`,
      [email, MAX_ATTEMPTS],
    );
    throw dead.rowCount ? locked() : expired();
  }
  if (!same(code, row.code_hash)) throw row.attempts >= MAX_ATTEMPTS ? locked() : wrong();

  const used = await pool.query(
    'update otp_codes set consumed_at = now() where id = $1 and consumed_at is null',
    [row.id],
  );
  if (!used.rowCount) throw expired();
}

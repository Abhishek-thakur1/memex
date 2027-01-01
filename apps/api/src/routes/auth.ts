import type { FastifyInstance } from 'fastify';
import {
  Ok,
  OtpRequest,
  OtpRequestResponse,
  OtpVerifyRequest,
  OtpVerifyResponse,
  RefreshRequest,
  Tokens,
} from '@memex/shared';
import { checkCode, requestCode, RESEND_SECONDS } from '../auth/codes.js';
import { logout, refresh, startFamily } from '../auth/tokens.js';
import { transaction } from '../db.js';
import { AppError, parse } from '../errors.js';
import { toUser, USER_COLUMNS, type UserRow } from '../users.js';

/** All public: they are how you get a token. */
export async function authRoutes(app: FastifyInstance): Promise<void> {
  app.post('/auth/otp/request', async (req) => {
    const { email } = parse(OtpRequest, req.body);
    await requestCode(email, req.ip, req.log);
    return OtpRequestResponse.parse({ resendInSeconds: RESEND_SECONDS });
  });

  app.post('/auth/otp/verify', async (req) => {
    const { email, code } = parse(OtpVerifyRequest, req.body);
    await checkCode(email, code);
    const session = await transaction(async (db) => {
      const added = await db.query<UserRow>(
        `insert into users (email) values ($1) on conflict (email) do nothing
         returning ${USER_COLUMNS}`,
        [email],
      );
      const user =
        added.rows[0] ??
        (
          await db.query<UserRow>(
            `select ${USER_COLUMNS} from users where email = $1 and deleted_at is null and not is_house`,
            [email],
          )
        ).rows[0];
      if (!user) throw new AppError(403, 'ACCOUNT_DELETED', 'This account was deleted.');
      const tokens = await startFamily(db, user.id);
      return { ...tokens, user: toUser(user), isNew: added.rowCount === 1 };
    });
    return OtpVerifyResponse.parse(session);
  });

  app.post('/auth/refresh', async (req) => {
    const { refreshToken } = parse(RefreshRequest, req.body);
    return Tokens.parse(await refresh(refreshToken));
  });

  app.post('/auth/logout', async (req) => {
    const { refreshToken } = parse(RefreshRequest, req.body);
    await logout(refreshToken);
    return Ok.parse({ ok: true });
  });
}

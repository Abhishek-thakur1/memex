import {
  NameCheck,
  OtpRequestResponse,
  Session,
  User,
  type OtpRequest,
  type OtpVerifyRequest,
  type ProfileSetupRequest,
} from '@memex/shared';
import { ApiError } from '@/lib/apiClient';
import { respond } from '@/mocks/respond';
import { DEMO_ID, DEMO_NAME, openAccount } from '@/mocks/world';
import { currentUser } from './session';

const TAKEN = [
  'dalal_doge',
  'stonks_guru',
  'meme_mehta',
  'chai_trader',
  'admin',
  'memex',
  DEMO_NAME,
];

// MOCK(brick-1) POST /auth/otp/request. Sends nothing.
export const requestCode = (_body: OtpRequest) =>
  respond(OtpRequestResponse, () => ({ resendInSeconds: 30 }));

// MOCK(brick-1) POST /auth/otp/verify. Any six digits pass, except 000000.
// An address that starts with "demo" is a returning trader with the full demo portfolio. Any other
// address is a new sign-up.
export const verifyCode = ({ email, code }: OtpVerifyRequest) =>
  respond(Session, () => {
    if (code === '000000') {
      throw new ApiError(400, 'WRONG_CODE', 'That code isn’t right. Check it and try again.');
    }
    const demo = email.toLowerCase().startsWith('demo');
    openAccount(demo);
    return {
      accessToken: 'mock-access',
      refreshToken: 'mock-refresh',
      user: {
        id: demo ? DEMO_ID : 'me',
        username: demo ? DEMO_NAME : null,
        avatarColor: 'violet' as const,
      },
    };
  });

// MOCK(brick-1) GET /users/name-check
export const checkName = (username: string) =>
  respond(NameCheck, () => {
    const lower = username.toLowerCase();
    const available = !TAKEN.includes(lower) || lower === currentUser()?.username?.toLowerCase();
    return { available, suggestion: available ? null : `${username.slice(0, 17)}_07` };
  });

// MOCK(brick-1) POST /me/profile
export const setupProfile = ({ username, avatarColor }: ProfileSetupRequest) =>
  respond(User, () => ({ id: 'me', username, avatarColor }));

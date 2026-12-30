import {
  NameCheck,
  OtpRequestResponse,
  OtpVerifyResponse,
  User,
  type MeUpdateRequest,
  type OtpRequest,
  type OtpVerifyRequest,
} from '@memex/shared';
import { api, tokens } from '@/lib/apiClient';
import { openAccount } from '@/mocks/world';

export const requestCode = async (body: OtpRequest) =>
  OtpRequestResponse.parse(
    await api<unknown>('/auth/otp/request', { method: 'POST', body, auth: false }),
  );

export async function verifyCode(body: OtpVerifyRequest) {
  const session = OtpVerifyResponse.parse(
    await api<unknown>('/auth/otp/verify', { method: 'POST', body, auth: false }),
  );
  // MOCK(brick-3) The account is real, its coins and trades are not yet. An address that starts
  // with "demo" gets the full demo portfolio, any other a new trader's.
  openAccount(body.email.toLowerCase().startsWith('demo'));
  return session;
}

export const checkName = async (username: string) =>
  NameCheck.parse(await api<unknown>(`/users/name-check?username=${encodeURIComponent(username)}`));

/** The setup screen and Edit profile. */
export const updateMe = async (body: MeUpdateRequest) =>
  User.parse(await api<unknown>('/me', { method: 'PATCH', body }));

/**
 * Tells the server to end this sign-in. Signing out always works, even offline: the phone forgets
 * its tokens either way.
 */
export async function signOut() {
  const refreshToken = await tokens.refresh();
  if (!refreshToken) return;
  await api('/auth/logout', {
    method: 'POST',
    body: { refreshToken },
    auth: false,
    timeout: 4_000,
  }).catch(() => {});
}

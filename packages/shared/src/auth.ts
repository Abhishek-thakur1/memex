import { z } from 'zod';
import { AvatarColor, Coins, Id, Username } from './common.ts';

/** The Terms a new trader agrees to. Change it whenever the text of the Terms changes. */
export const TERMS_VERSION = '2026-12-v1';

/** POST /v1/auth/otp/request (public). Emails are compared and stored in lowercase. */
export const OtpRequest = z.object({
  email: z.email('Enter a valid email address.').max(254).toLowerCase(),
});
export type OtpRequest = z.infer<typeof OtpRequest>;

export const OtpRequestResponse = z.object({ resendInSeconds: z.number().int().nonnegative() });
export type OtpRequestResponse = z.infer<typeof OtpRequestResponse>;

export const User = z.object({
  id: Id,
  /** Null until the profile is set up. */
  username: Username.nullable(),
  avatarColor: AvatarColor,
});
export type User = z.infer<typeof User>;

/** POST /v1/auth/otp/verify (public) */
export const OtpVerifyRequest = OtpRequest.extend({
  code: z.string().regex(/^\d{6}$/, 'The code is 6 digits.'),
});
export type OtpVerifyRequest = z.infer<typeof OtpVerifyRequest>;

/** The access token lasts 15 minutes, the refresh token 30 days and one use. */
export const Tokens = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
});
export type Tokens = z.infer<typeof Tokens>;

export const Session = Tokens.extend({ user: User });
export type Session = z.infer<typeof Session>;

export const OtpVerifyResponse = Session.extend({
  /** True only for the sign-in that created the account. */
  isNew: z.boolean(),
});
export type OtpVerifyResponse = z.infer<typeof OtpVerifyResponse>;

/** POST /v1/auth/refresh (public), answered with Tokens, and POST /v1/auth/logout (public) */
export const RefreshRequest = z.object({ refreshToken: z.string().min(1).max(512) });
export type RefreshRequest = z.infer<typeof RefreshRequest>;

/** GET /v1/me */
export const Me = User.extend({ coins: Coins });
export type Me = z.infer<typeof Me>;

/**
 * PATCH /v1/me. Setting the first username also needs both ticks from the setup screen;
 * after that they are ignored.
 */
export const MeUpdateRequest = z
  .object({
    username: Username,
    avatarColor: AvatarColor,
    isAdult: z.literal(true),
    acceptedTerms: z.literal(true),
  })
  .partial()
  .refine((body) => body.username !== undefined || body.avatarColor !== undefined, {
    message: 'Nothing to change.',
  });
export type MeUpdateRequest = z.infer<typeof MeUpdateRequest>;

/** GET /v1/users/name-check?username= */
export const NameCheckQuery = z.object({ username: Username });
export type NameCheckQuery = z.infer<typeof NameCheckQuery>;

export const NameCheck = z.object({
  available: z.boolean(),
  /** A free name close to the one that was taken. */
  suggestion: Username.nullable(),
});
export type NameCheck = z.infer<typeof NameCheck>;

/** POST /v1/me/profile, once, after the first sign-in */
export const ProfileSetupRequest = z.object({
  username: Username,
  avatarColor: AvatarColor,
  isAdult: z.literal(true),
  acceptedTerms: z.literal(true),
});
export type ProfileSetupRequest = z.infer<typeof ProfileSetupRequest>;

/** PATCH /v1/me/profile */
export const ProfileUpdateRequest = ProfileSetupRequest.pick({ username: true, avatarColor: true });
export type ProfileUpdateRequest = z.infer<typeof ProfileUpdateRequest>;

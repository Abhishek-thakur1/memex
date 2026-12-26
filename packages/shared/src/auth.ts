import { z } from 'zod';
import { AvatarColor, Id, Username } from './common.ts';

/** POST /v1/auth/otp/request (public) */
export const OtpRequest = z.object({ email: z.email().max(254) });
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
export const OtpVerifyRequest = OtpRequest.extend({ code: z.string().regex(/^\d{6}$/) });
export type OtpVerifyRequest = z.infer<typeof OtpVerifyRequest>;

export const Session = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  user: User,
});
export type Session = z.infer<typeof Session>;

/** GET /v1/users/name-check?username= */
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

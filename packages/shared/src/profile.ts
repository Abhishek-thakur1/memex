import { z } from 'zod';
import { AvatarColor, Id, Username } from './common.ts';

export const Badge = z.object({
  id: Id,
  label: z.string(),
  earned: z.boolean(),
  /** Such as { done: 4, total: 7 }. Null when it can't be counted. */
  progress: z.object({ done: z.number().int(), total: z.number().int().positive() }).nullable(),
});
export type Badge = z.infer<typeof Badge>;

/** GET /v1/me/profile */
export const Profile = z.object({
  username: Username,
  avatarColor: AvatarColor,
  level: z.number().int().positive(),
  levelName: z.string(),
  /** Progress through the current level, 0 to 1. */
  levelProgress: z.number().min(0).max(1),
  xpToNext: z.number().int().nonnegative(),
  followers: z.number().int().nonnegative(),
  following: z.number().int().nonnegative(),
  /** Best daily rank so far. */
  bestRank: z.number().int().positive().nullable(),
  streakDays: z.number().int().nonnegative(),
  /** Days in a row that earn the gold frame. */
  streakGoal: z.number().int().positive(),
  streakFreezes: z.number().int().nonnegative(),
  badges: z.array(Badge),
});
export type Profile = z.infer<typeof Profile>;

/** GET and PUT /v1/me/notifications */
export const NotificationPrefs = z.object({
  holdingsMove: z.boolean(),
  listingResult: z.boolean(),
  dailyBonus: z.boolean(),
});
export type NotificationPrefs = z.infer<typeof NotificationPrefs>;

/** GET /v1/me/blocks. PUT and DELETE /v1/me/blocks/:username block and unblock. */
export const BlockedUser = z.object({ username: z.string(), avatarColor: AvatarColor });
export type BlockedUser = z.infer<typeof BlockedUser>;
export const BlockedUsers = z.array(BlockedUser);

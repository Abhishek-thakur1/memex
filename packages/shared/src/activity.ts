import { z } from 'zod';
import { Amount, Id, Timestamp } from './common.ts';

const base = { id: Id, at: Timestamp, unread: z.boolean() };
const meme = { memeId: Id, caption: z.string() };

/** GET /v1/activity, newest first */
export const ActivityItem = z.discriminatedUnion('kind', [
  z.object({
    ...base,
    ...meme,
    kind: z.literal('meme_bought'),
    buyers: z.number().int().positive(),
    changePct: z.number(),
  }),
  z.object({
    ...base,
    kind: z.literal('followed'),
    username: z.string(),
    rankToday: z.number().int().positive().nullable(),
    followingBack: z.boolean(),
  }),
  z.object({
    ...base,
    kind: z.literal('rank_up'),
    rank: z.number().int().positive(),
    placesToGo: z.number().int().positive(),
    milestone: z.number().int().positive(),
  }),
  z.object({
    ...base,
    ...meme,
    kind: z.literal('holding_moved'),
    changePct: z.number(),
    shares: z.number().int().positive(),
  }),
  z.object({ ...base, ...meme, kind: z.literal('meme_listed') }),
  z.object({
    ...base,
    kind: z.literal('quests_done'),
    quests: z.number().int().positive(),
    reward: Amount,
    streakDays: z.number().int().nonnegative(),
  }),
]);
export type ActivityItem = z.infer<typeof ActivityItem>;
export const ActivityList = z.array(ActivityItem);

/** PUT and DELETE /v1/users/:username/follow */
export const FollowResponse = z.object({ following: z.boolean() });
export type FollowResponse = z.infer<typeof FollowResponse>;

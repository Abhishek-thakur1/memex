import { z } from 'zod';

export const LeaderboardTab = z.enum(['today', 'all_time', 'friends']);
export type LeaderboardTab = z.infer<typeof LeaderboardTab>;

export const LeaderboardEntry = z.object({
  rank: z.number().int().positive(),
  username: z.string(),
  gainPct: z.number(),
  isYou: z.boolean(),
});
export type LeaderboardEntry = z.infer<typeof LeaderboardEntry>;

/** GET /v1/leaderboard?tab= */
export const Leaderboard = z.object({
  /** The top 100. */
  entries: z.array(LeaderboardEntry),
  /** Null when you aren't ranked. */
  you: z
    .object({
      rank: z.number().int().positive(),
      gainPct: z.number(),
      /** The trader just above you. Null when you are first. */
      next: z
        .object({
          rank: z.number().int().positive(),
          username: z.string(),
          gapPct: z.number(),
          /** How far you are from your last rank to theirs, 0 to 1. */
          progress: z.number().min(0).max(1),
        })
        .nullable(),
    })
    .nullable(),
});
export type Leaderboard = z.infer<typeof Leaderboard>;

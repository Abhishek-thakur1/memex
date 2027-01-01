import { z } from 'zod';

export const LeaderboardEntry = z.object({
  rank: z.number().int().positive(),
  username: z.string(),
  gainPct: z.number(),
  isYou: z.boolean(),
});
export type LeaderboardEntry = z.infer<typeof LeaderboardEntry>;

/** `today` counts from 00:00 IST, `all` from the coins you started with. */
export const LeaderboardPeriod = z.enum(['today', 'all']);
export type LeaderboardPeriod = z.infer<typeof LeaderboardPeriod>;
export const LeaderboardQuery = z.object({ period: LeaderboardPeriod.default('today') });

/** GET /v1/leaderboard?period=. Traders join with their first trade. */
export const Ranking = z.object({
  /** The top 100. */
  entries: z.array(LeaderboardEntry),
  /** Null until your first trade. */
  you: z
    .object({
      rank: z.int().positive(),
      gainPct: z.number(),
      /** The trader just above you. Null when you are first. */
      next: z
        .object({ rank: z.int().positive(), username: z.string(), gapPct: z.number() })
        .nullable(),
    })
    .nullable(),
});
export type Ranking = z.infer<typeof Ranking>;

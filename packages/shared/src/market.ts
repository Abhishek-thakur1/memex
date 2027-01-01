import { z } from 'zod';
import { Amount, AvatarColor, Cursor, Id, Timestamp } from './common.ts';

export const MemeTag = z.enum(['cricket', 'bollywood', 'dalal_street', 'tech', 'college_life']);
export type MemeTag = z.infer<typeof MemeTag>;

/** PUT (like) and DELETE (unlike) /v1/memes/:id/like */
export const LikeResponse = z.object({
  liked: z.boolean(),
  likes: z.number().int().nonnegative(),
});
export type LikeResponse = z.infer<typeof LikeResponse>;

export const ReportReason = z.enum([
  'hateful',
  'sexual',
  'violent',
  'real_person',
  'copyright',
  'spam',
]);
export type ReportReason = z.infer<typeof ReportReason>;

/** POST /v1/memes/:id/report */
export const ReportRequest = z.object({ reason: ReportReason });
export type ReportRequest = z.infer<typeof ReportRequest>;

/** `top` is the biggest 24 hour gain, `losers` the biggest fall. */
export const MemeSort = z.enum(['trending', 'new', 'top', 'losers']);
export type MemeSort = z.infer<typeof MemeSort>;

/** GET /v1/memes?sort=&cursor= (public) */
export const MemesQuery = z.object({
  sort: MemeSort.default('trending'),
  cursor: Cursor.optional(),
});

export const MemeSummary = z.object({
  id: Id,
  title: z.string(),
  creatorName: z.string(),
  creatorColor: AvatarColor,
  /** Either a full address or a path on the API's own host. */
  imageUrl: z.string(),
  /** Shares out. Every price follows from this, see curve.ts. */
  supply: z.int().nonnegative(),
  price: Amount,
  /** Percent. */
  change24h: z.number(),
  holders: z.int().nonnegative(),
  likes: z.int().nonnegative(),
  /** False when signed out. */
  liked: z.boolean(),
  /** Prices over the last day, oldest first. Ends at `price`. */
  spark: z.array(Amount),
});
export type MemeSummary = z.infer<typeof MemeSummary>;

export const MemePage = z.object({ items: z.array(MemeSummary), nextCursor: Cursor.nullable() });
export type MemePage = z.infer<typeof MemePage>;

/** What you hold of one meme. */
export const Stake = z.object({
  shares: z.int().positive(),
  /** What these shares cost you, at average cost. */
  cost: Amount,
  /** What selling all of them would pay now, along the curve. Not price × shares. */
  value: Amount,
  profit: Amount,
  profitPct: z.number(),
});
export type Stake = z.infer<typeof Stake>;

/** GET /v1/memes/:id (public) */
export const MemeView = MemeSummary.extend({
  createdAt: Timestamp,
  /** You posted it, so there is nobody to block or report. */
  mine: z.boolean(),
  /** Null when you hold none, or are signed out. */
  stake: Stake.nullable(),
});
export type MemeView = z.infer<typeof MemeView>;

export const HistoryRange = z.enum(['1h', '1d', '7d', 'all']);
export type HistoryRange = z.infer<typeof HistoryRange>;
export const HistoryQuery = z.object({ range: HistoryRange.default('1d') });

/** GET /v1/memes/:id/history?range= (public): evenly spaced, oldest first, ends now */
export const PriceHistory = z.object({
  range: HistoryRange,
  points: z.array(z.object({ at: Timestamp, price: Amount })).min(2),
});
export type PriceHistory = z.infer<typeof PriceHistory>;

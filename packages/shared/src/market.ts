import { z } from 'zod';
import { AvatarColor, Coins, Id } from './common.ts';

export const MarketTab = z.enum(['trending', 'new', 'gainers', 'losers']);
export type MarketTab = z.infer<typeof MarketTab>;

export const MemeTag = z.enum(['cricket', 'bollywood', 'dalal_street', 'tech', 'college_life']);
export type MemeTag = z.infer<typeof MemeTag>;

/** GET /v1/memes?tab= */
export const Meme = z.object({
  id: Id,
  caption: z.string().min(1).max(120),
  creatorName: z.string(),
  imageUrl: z.string().nullable(),
  price: Coins,
  /** Percent. */
  change24h: z.number(),
  /** Recent prices, oldest first. */
  spark: z.array(Coins),
  /** What 10 shares cost right now, for the one-tap buttons. */
  buy10Cost: Coins,
});
export type Meme = z.infer<typeof Meme>;
export const MemeList = z.array(Meme);

export const Position = z.object({
  shares: z.number().int().positive(),
  avgPrice: Coins,
  /** What selling every share would pay now, along the curve. */
  value: Coins,
  profit: Coins,
  profitPct: z.number(),
});
export type Position = z.infer<typeof Position>;

export const PriceRange = z.enum(['1D', '1W', 'ALL']);
export type PriceRange = z.infer<typeof PriceRange>;

/** GET /v1/memes/:id */
export const MemeDetail = Meme.extend({
  holders: z.number().int().nonnegative(),
  likes: z.number().int().nonnegative(),
  liked: z.boolean(),
  /** You posted it, so there is nobody to block or report. */
  mine: z.boolean(),
  /** Prices for each range, oldest first. Each ends at the current price. */
  history: z.record(PriceRange, z.array(Coins).min(1)),
  /** Null when you own none. */
  position: Position.nullable(),
});
export type MemeDetail = z.infer<typeof MemeDetail>;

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

/** GET /v1/feed?tab= */
export const FeedTab = z.enum(['for_you', 'following']);
export type FeedTab = z.infer<typeof FeedTab>;

export const FeedItem = Meme.extend({
  creatorColor: AvatarColor,
  following: z.boolean(),
  mine: z.boolean(),
  holders: z.number().int().nonnegative(),
  likes: z.number().int().nonnegative(),
  liked: z.boolean(),
  lastTrade: z
    .object({ username: z.string(), shares: z.number().int().positive(), at: z.iso.datetime() })
    .nullable(),
});
export type FeedItem = z.infer<typeof FeedItem>;
export const Feed = z.array(FeedItem);

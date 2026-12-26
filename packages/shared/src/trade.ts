import { z } from 'zod';
import { Coins, Id, Timestamp } from './common.ts';

export const TradeSide = z.enum(['buy', 'sell']);
export type TradeSide = z.infer<typeof TradeSide>;

export const Shares = z.number().int().positive().max(100_000);

/** GET /v1/memes/:id/quote?side=&shares= */
export const QuoteRequest = z.object({ memeId: Id, side: TradeSide, shares: Shares });
export type QuoteRequest = z.infer<typeof QuoteRequest>;

export const Quote = QuoteRequest.extend({
  /** Price of the next share, before this trade. */
  price: Coins,
  avgPrice: Coins,
  /** How far this trade moves the price, in percent. Negative when selling. */
  impactPct: z.number(),
  total: Coins,
  balanceAfter: Coins,
  /** The most shares you could buy or sell right now. */
  maxShares: z.number().int().nonnegative(),
  /** False when there aren't enough coins, or shares, for it. */
  possible: z.boolean(),
});
export type Quote = z.infer<typeof Quote>;

/**
 * POST /v1/trades. Send the same idempotencyKey when retrying, so a trade never happens twice.
 * If the total moved over 2% from quotedTotal, the answer is 409 PRICE_MOVED.
 */
export const TradeRequest = QuoteRequest.extend({
  quotedTotal: Coins,
  idempotencyKey: z.string().min(16).max(64),
});
export type TradeRequest = z.infer<typeof TradeRequest>;

export const Trade = z.object({
  id: Id,
  memeId: Id,
  caption: z.string(),
  imageUrl: z.string().nullable(),
  side: TradeSide,
  shares: Shares,
  avgPrice: Coins,
  total: Coins,
  at: Timestamp,
});
export type Trade = z.infer<typeof Trade>;

/** GET /v1/trades: your history, newest first */
export const TradeHistory = z.array(Trade);

/** The answer to POST /v1/trades, and GET /v1/trades/:id */
export const TradeResult = z.object({
  trade: Trade,
  change24h: z.number(),
  /** Which holder you are, counted when you bought. Null after a sale. */
  holderNumber: z.number().int().positive().nullable(),
  rankBefore: z.number().int().positive(),
  rankAfter: z.number().int().positive(),
  questsDone: z.number().int().nonnegative(),
  questsTotal: z.number().int().positive(),
  /** Coins for finishing every quest today. The same for everyone, never random. */
  questReward: Coins,
  /** Whether you get a push when this meme moves 10%. */
  alertOn: z.boolean(),
});
export type TradeResult = z.infer<typeof TradeResult>;

/** PUT /v1/memes/:id/alert */
export const AlertRequest = z.object({ on: z.boolean() });
export type AlertRequest = z.infer<typeof AlertRequest>;

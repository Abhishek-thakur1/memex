import { z } from 'zod';
import { Amount, Coins, Cursor, Id, Timestamp } from './common.ts';
import { MAX_SHARES } from './curve.ts';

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

export const ShareCount = z.int().min(1).max(MAX_SHARES);

/** GET /v1/memes/:id/quote?side=&shares= (public) */
export const QuoteQuery = z.object({
  side: TradeSide,
  shares: z.coerce.number().pipe(ShareCount),
});

export const TradeQuote = z.object({
  memeId: Id,
  side: TradeSide,
  shares: ShareCount,
  /** Shares out when this was worked out. */
  supply: z.int().nonnegative(),
  /** What you would pay, or be paid. */
  amount: Amount,
  priceBefore: Amount,
  priceAfter: Amount,
});
export type TradeQuote = z.infer<typeof TradeQuote>;

const order = {
  memeId: z.uuid(),
  shares: ShareCount,
  /** One for each attempt. Sending it again returns the first result and never trades twice. */
  idempotencyKey: z.uuid(),
};

/** POST /v1/trades. A total past your limit answers 409 PRICE_MOVED. */
export const TradeOrder = z.discriminatedUnion('side', [
  z.object({ ...order, side: z.literal('buy'), maxAmount: Amount.nonnegative() }),
  z.object({ ...order, side: z.literal('sell'), minAmount: Amount.nonnegative() }),
]);
export type TradeOrder = z.infer<typeof TradeOrder>;

export const TradeRecord = z.object({
  id: Id,
  memeId: Id,
  title: z.string(),
  imageUrl: z.string(),
  side: TradeSide,
  shares: ShareCount,
  amount: Amount,
  priceAfter: Amount,
  at: Timestamp,
});
export type TradeRecord = z.infer<typeof TradeRecord>;

/** The answer to POST /v1/trades */
export const TradeReceipt = z.object({
  trade: TradeRecord,
  /** Your balance now. */
  coins: Amount,
  /** Your shares of this meme now. */
  sharesHeld: z.int().nonnegative(),
  /** How the meme and your rank stand now, not part of the trade itself. */
  change24h: z.number(),
  holders: z.int().nonnegative(),
  rankToday: z.int().positive().nullable(),
});
export type TradeReceipt = z.infer<typeof TradeReceipt>;

/** GET /v1/me/trades?cursor=, newest first */
export const TradesQuery = z.object({ cursor: Cursor.optional() });
export const TradePage = z.object({ items: z.array(TradeRecord), nextCursor: Cursor.nullable() });
export type TradePage = z.infer<typeof TradePage>;

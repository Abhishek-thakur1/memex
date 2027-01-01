import { z } from 'zod';
import { Amount, Cursor, Id, Timestamp } from './common.ts';
import { MAX_SHARES } from './curve.ts';

export const TradeSide = z.enum(['buy', 'sell']);
export type TradeSide = z.infer<typeof TradeSide>;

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

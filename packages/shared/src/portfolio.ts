import { z } from 'zod';
import { Amount, Id } from './common.ts';
import { Stake } from './market.ts';

export const NetWorthRange = z.enum(['1D', '1W', '1M', 'ALL']);
export type NetWorthRange = z.infer<typeof NetWorthRange>;

export const PortfolioHolding = Stake.extend({
  memeId: Id,
  title: z.string(),
  imageUrl: z.string(),
  supply: z.int().nonnegative(),
  price: Amount,
  spark: z.array(Amount),
});
export type PortfolioHolding = z.infer<typeof PortfolioHolding>;

/** GET /v1/me/portfolio */
export const MyPortfolio = z.object({
  /** `coins` plus `memes`. The leaderboard ranks on the same number. */
  netWorth: Amount,
  coins: Amount,
  /** The sell value of every holding. */
  memes: Amount,
  /** Since 00:00 IST. */
  dayChange: Amount,
  dayChangePct: z.number(),
  /** Net worth over time, oldest first. Each range ends at `netWorth`. */
  history: z.record(NetWorthRange, z.array(Amount).min(2)),
  /** Most valuable first. */
  holdings: z.array(PortfolioHolding),
  /** False until the first trade: Home then helps you make it. */
  hasTraded: z.boolean(),
});
export type MyPortfolio = z.infer<typeof MyPortfolio>;

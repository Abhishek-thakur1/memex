import { z } from 'zod';
import { Amount, Coins, Id } from './common.ts';
import { Stake } from './market.ts';

export const NetWorthRange = z.enum(['1D', '1W', '1M', 'ALL']);
export type NetWorthRange = z.infer<typeof NetWorthRange>;

export const Holding = z.object({
  memeId: Id,
  caption: z.string(),
  imageUrl: z.string().nullable(),
  shares: z.number().int().positive(),
  avgPrice: Coins,
  /** What selling every share would pay now, along the curve. Not price × shares. */
  value: Coins,
  profit: Coins,
  changePct: z.number(),
  spark: z.array(Coins),
});
export type Holding = z.infer<typeof Holding>;

/** GET /v1/portfolio */
export const Portfolio = z.object({
  /** Net worth: `coins` plus `memes`. */
  total: Coins,
  coins: Coins,
  /** The sell value of every holding. The leaderboard ranks on the same number. */
  memes: Coins,
  /** Share of the total held in memes, 0 to 1. */
  memesShare: z.number().min(0).max(1),
  dayChangePct: z.number(),
  /** Net worth over time for each range, oldest first. Every range ends at `total`. */
  netWorth: z.record(NetWorthRange, z.array(Coins).min(1)),
  holdings: z.array(Holding),
  /** False until the first trade: Home then helps you make it. */
  hasTraded: z.boolean(),
  /** Puts the dot on the bell. */
  unreadActivity: z.boolean(),
  roastsLeft: z.number().int().nonnegative(),
  streakDays: z.number().int().nonnegative(),
  streakFreezes: z.number().int().nonnegative(),
  questsDone: z.number().int().nonnegative(),
  questsTotal: z.number().int().positive(),
  dailyBonus: Coins,
});
export type Portfolio = z.infer<typeof Portfolio>;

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

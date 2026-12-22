export type Range = '1D' | '1W' | '1M' | 'ALL';

export type Holding = {
  memeId: string;
  caption: string;
  value: number;
  changePct: number;
};

export type PortfolioSummary = {
  /** Net worth over time for each range, oldest first. Every range ends at the latest value. */
  netWorth: Record<Range, readonly number[]>;
  holdings: Holding[];
  streakDays: number;
  streakFreezes: number;
  questsDone: number;
  questsTotal: number;
  dailyBonus: number;
};

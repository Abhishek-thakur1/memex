import type { PortfolioSummary } from './types';

// Mock until the portfolio API exists (brick 3). Real figures come from the server: the app
// never does coin maths, it only draws what it is given.
const MOCK: PortfolioSummary = {
  netWorth: {
    '1D': [
      16322, 16361, 16356, 16384, 16402, 16345, 16308, 16362, 16424, 16441, 16492, 16573, 16574,
      16508, 16506, 16546, 16548, 16569, 16676, 16761, 16748, 16736, 16770, 16754, 16902.75,
    ],
    '1W': [
      17480, 17395, 17510, 17620, 17466, 17302, 17340, 17188, 17050, 17122, 16980, 16810, 16744,
      16902.75,
    ],
    '1M': [
      13250, 13410, 13380, 13720, 14105, 13960, 14230, 14810, 15240, 15090, 15530, 15980, 15860,
      16240, 16710, 17150, 17480, 17510, 17188, 16980, 16902.75,
    ],
    ALL: [
      10000, 10120, 9840, 9610, 10350, 11240, 11020, 12180, 13250, 14105, 15240, 17480, 16902.75,
    ],
  },
  holdings: [
    { memeId: '1', caption: 'Nifty red, me green (in the face)', value: 2901.6, changePct: 26.7 },
    { memeId: '2', caption: 'Placement season vs my CGPA', value: 1472, changePct: 14.3 },
    { memeId: '5', caption: 'Monday standup energy', value: 663, changePct: -10.9 },
  ],
  streakDays: 4,
  streakFreezes: 1,
  questsDone: 2,
  questsTotal: 3,
  dailyBonus: 500,
};

export async function fetchPortfolio(): Promise<PortfolioSummary> {
  await new Promise((r) => setTimeout(r, 300));
  return MOCK;
}

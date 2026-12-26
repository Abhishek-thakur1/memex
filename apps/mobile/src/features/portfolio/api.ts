import { Portfolio } from '@memex/shared';
import { priceAt, round1, round2 } from '@/mocks/curve';
import { respond } from '@/mocks/respond';
import { world } from '@/mocks/world';

/** Net worth so far, without the current value, which is worked out below. */
const PAST = {
  '1D': [
    16322, 16361, 16356, 16384, 16402, 16345, 16308, 16362, 16424, 16441, 16492, 16573, 16574,
    16508, 16506, 16546, 16548, 16569, 16676, 16761, 16748, 16736, 16770, 16754,
  ],
  '1W': [17480, 17395, 17510, 17620, 17466, 17302, 17340, 17188, 17050, 17122, 16980, 16810, 16744],
  '1M': [
    13250, 13410, 13380, 13720, 14105, 13960, 14230, 14810, 15240, 15090, 15530, 15980, 15860,
    16240, 16710, 17150, 17480, 17510, 17188, 16980,
  ],
  ALL: [10000, 10120, 9840, 9610, 10350, 11240, 11020, 12180, 13250, 14105, 15240, 17480],
};

const REST = {
  roastsLeft: 3,
  streakDays: 4,
  streakFreezes: 1,
  questsTotal: 3,
  dailyBonus: 500,
};

function answer(): Portfolio {
  const holdings = [...world.positions].flatMap(([memeId, held]) => {
    const m = world.memes.find((x) => x.id === memeId);
    if (!m) return [];
    const value = round2(held.shares * priceAt(m.supply));
    return {
      memeId,
      caption: m.caption,
      imageUrl: m.imageUrl,
      shares: held.shares,
      avgPrice: round2(held.cost / held.shares),
      value,
      profit: round2(value - held.cost),
      changePct: round1((value / held.cost - 1) * 100),
      spark: m.history['1D'].filter((_, i) => i % 4 === 0),
    };
  });
  const memes = round2(holdings.reduce((sum, h) => sum + h.value, 0));
  const total = round2(world.balance + memes);
  return {
    ...REST,
    total,
    coins: world.balance,
    memes,
    memesShare: total === 0 ? 0 : memes / total,
    dayChangePct: round1((total / PAST['1D'][0]! - 1) * 100),
    netWorth: {
      '1D': [...PAST['1D'], total],
      '1W': [...PAST['1W'], total],
      '1M': [...PAST['1M'], total],
      ALL: [...PAST.ALL, total],
    },
    holdings,
    questsDone: world.questsDone,
  };
}

const newcomer = (): Portfolio => {
  const flat = [10000, 10000];
  return {
    ...REST,
    total: 10000,
    coins: 10000,
    memes: 0,
    memesShare: 0,
    dayChangePct: 0,
    netWorth: { '1D': flat, '1W': flat, '1M': flat, ALL: flat },
    holdings: [],
    questsDone: 0,
    streakDays: 1,
  };
};

// MOCK(brick-3) GET /portfolio
export const fetchPortfolio = () => respond(Portfolio, answer, newcomer);

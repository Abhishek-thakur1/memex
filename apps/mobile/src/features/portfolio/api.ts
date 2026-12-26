import { Portfolio } from '@memex/shared';
import { round1, round2, saleOf } from '@/mocks/curve';
import { respond } from '@/mocks/respond';
import { gainToday, netWorth, world } from '@/mocks/world';

/** The demo trader's net worth so far. The current value is added below. */
const DEMO_PAST = {
  '1D': [
    16182, 16221, 16216, 16244, 16262, 16205, 16168, 16222, 16284, 16301, 16352, 16433, 16434,
    16368, 16366, 16406, 16408, 16429, 16536, 16621, 16608, 16596, 16630, 16614,
  ],
  '1W': [17340, 17255, 17370, 17480, 17326, 17162, 17200, 17048, 16910, 16982, 16840, 16670, 16604],
  '1M': [
    13110, 13270, 13240, 13580, 13965, 13820, 14090, 14670, 15100, 14950, 15390, 15840, 15720,
    16100, 16570, 17010, 17340, 17370, 17048, 16840,
  ],
  ALL: [10000, 9980, 9700, 9470, 10210, 11100, 10880, 12040, 13110, 13965, 15100, 17340],
};

/** A new account has always been worth its starting coins. */
const flat = () => [world.dayOpen];
const NEW_PAST = () => ({ '1D': flat(), '1W': flat(), '1M': flat(), ALL: flat() });

function answer(): Portfolio {
  const holdings = [...world.positions].flatMap(([memeId, held]) => {
    const m = world.memes.find((x) => x.id === memeId);
    if (!m) return [];
    const value = saleOf(m.supply, held.shares);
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
  const total = netWorth();
  const past = world.demo ? DEMO_PAST : NEW_PAST();
  return {
    total,
    coins: world.balance,
    memes,
    memesShare: total === 0 ? 0 : memes / total,
    dayChangePct: gainToday(),
    netWorth: {
      '1D': [...past['1D'], total],
      '1W': [...past['1W'], total],
      '1M': [...past['1M'], total],
      ALL: [...past.ALL, total],
    },
    holdings,
    hasTraded: world.trades.length > 0,
    unreadActivity: world.activity.some((a) => a.unread),
    roastsLeft: 3,
    streakDays: world.streakDays,
    streakFreezes: 1,
    questsDone: world.questsDone,
    questsTotal: 3,
    dailyBonus: 500,
  };
}

/** What a new account gets, for the mock server's "empty" mode. */
const newcomer = (): Portfolio => {
  const flatLine = [10000, 10000];
  return {
    ...answer(),
    total: 10000,
    coins: 10000,
    memes: 0,
    memesShare: 0,
    dayChangePct: 0,
    netWorth: { '1D': flatLine, '1W': flatLine, '1M': flatLine, ALL: flatLine },
    holdings: [],
    hasTraded: false,
    unreadActivity: false,
    streakDays: 1,
    questsDone: 0,
  };
};

// MOCK(brick-3) GET /portfolio
export const fetchPortfolio = () => respond(Portfolio, answer, newcomer);

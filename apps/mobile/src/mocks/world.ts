import { Image } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import type {
  ActivityItem,
  AvatarColor,
  Listing,
  Meme,
  NotificationPrefs,
  TradeResult,
} from '@memex/shared';
import { costOf, priceAt, round1, round2, saleOf, supplyAt } from './curve';

/**
 * The whole mock server's memory: one account and one market, shared by every feature's api.ts,
 * so a buy shows up in the portfolio, the history and the meme. Restarting the app resets it.
 * Only api.ts files may import this.
 */
export type WorldMeme = {
  id: string;
  caption: string;
  creatorName: string;
  creatorColor: AvatarColor;
  imageUrl: string | null;
  /** Shares out. The price comes from this and nothing else. */
  supply: number;
  /** Price a day ago. */
  open: number;
  holders: number;
  likes: number;
  liked: boolean;
  alertOn: boolean;
  history: Record<'1D' | '1W' | 'ALL', number[]>;
};

const image = (asset: number) => Image.resolveAssetSource(asset)?.uri ?? null;

/** A wandering line from one price to another. The same seed always draws the same line. */
function wander(from: number, to: number, points: number, seed: number): number[] {
  let state = seed * 7919 + 17;
  const random = () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647 - 0.5;
  };
  const swing = Math.max(Math.abs(to - from), from * 0.06) * 0.35;
  let drift = 0;
  return Array.from({ length: points }, (_, i) => {
    const p = i / (points - 1);
    drift = drift * 0.7 + random() * swing;
    const v = from + (to - from) * p + drift * Math.sin(Math.PI * p);
    return i === points - 1 ? to : Math.max(10, round2(v));
  });
}

function meme(
  id: string,
  caption: string,
  creatorName: string,
  creatorColor: AvatarColor,
  imageUrl: string | null,
  price: number,
  change: number,
  holders: number,
  likes: number,
): WorldMeme {
  const open = round2(price / (1 + change / 100));
  const seed = Number(id);
  return {
    id,
    caption,
    creatorName,
    creatorColor,
    imageUrl,
    supply: supplyAt(price),
    open,
    holders,
    likes,
    liked: false,
    alertOn: true,
    history: {
      '1D': wander(open, price, 25, seed),
      '1W': wander(Math.max(10, open * 0.9), price, 29, seed + 10),
      ALL: wander(10, price, 33, seed + 20),
    },
  };
}

const art = {
  nifty: image(require('../../assets/mock/nifty.png')),
  placement: image(require('../../assets/mock/placement.png')),
  cricket: image(require('../../assets/mock/cricket.png')),
  chai: image(require('../../assets/mock/chai.png')),
  standup: image(require('../../assets/mock/standup.png')),
  intern: image(require('../../assets/mock/intern.png')),
};

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const HOUR = 60;
const DAY = 24 * HOUR;

/** "yes" while the signed-in account has the demo portfolio. */
const DEMO_KEY = 'memex.mock-demo';
const DEMO_NAME = 'abhi_trades';
const START = 10_000;

const market = (demo: boolean): WorldMeme[] => [
  meme('6', 'Intern pushed to main', 'git_blame', 'pink', art.intern, 12.3, -14.8, 61, 48),
  meme(
    '3',
    'No-ball in the last over again',
    'cover_drive',
    'green',
    art.cricket,
    15.92,
    12.4,
    97,
    64,
  ),
  meme('4', 'Chai over coffee, no debate', 'filter_kaapi', 'yellow', art.chai, 10.84, 2.1, 38, 29),
  meme(
    '1',
    'Nifty red, me green (in the face)',
    'chai_trader',
    'violet',
    art.nifty,
    24.18,
    38.2,
    214,
    86,
  ),
  meme(
    '2',
    'Placement season vs my CGPA',
    // Posted by the demo trader.
    demo ? '' : DEMO_NAME,
    'violet',
    art.placement,
    18.4,
    21.7,
    143,
    112,
  ),
  meme('5', 'Monday standup energy', 'deploy_friday', 'blue', art.standup, 11.05, -6.3, 52, 33),
];

const demoActivity = (): ActivityItem[] => [
  {
    id: 'a1',
    kind: 'meme_bought',
    at: ago(5),
    unread: true,
    memeId: '2',
    caption: 'Placement season vs my CGPA',
    buyers: 12,
    changePct: 21.7,
  },
  {
    id: 'a2',
    kind: 'followed',
    at: ago(18),
    unread: false,
    username: 'dalal_doge',
    rankToday: 1,
    followingBack: false,
  },
  {
    id: 'a3',
    kind: 'rank_up',
    at: ago(HOUR),
    unread: true,
    rank: 42,
    placesToGo: 12,
    milestone: 30,
  },
  {
    id: 'a4',
    kind: 'holding_moved',
    at: ago(DAY + HOUR),
    unread: false,
    memeId: '5',
    caption: 'Monday standup energy',
    changePct: -13.3,
    shares: 60,
  },
  {
    id: 'a5',
    kind: 'meme_listed',
    at: ago(2 * DAY),
    unread: false,
    memeId: '2',
    caption: 'Placement season vs my CGPA',
  },
  {
    id: 'a6',
    kind: 'quests_done',
    at: ago(2 * DAY + HOUR),
    unread: false,
    quests: 3,
    reward: 300,
    streakDays: 3,
  },
];

/** The buys behind the demo holdings, so History isn't empty and adds up. */
const PAST: [string, number, number, number][] = [
  ['1', 120, 2289.6, DAY + 3 * HOUR],
  ['5', 60, 744, 3 * DAY],
  ['2', 80, 1288, 6 * DAY],
  ['4', 55, 577.5, 9 * DAY],
];

const demoTrades = (memes: WorldMeme[]): TradeResult[] =>
  PAST.flatMap(([memeId, shares, total, minutes]) => {
    const m = memes.find((x) => x.id === memeId);
    if (!m) return [];
    return {
      trade: {
        id: `t${memeId}`,
        memeId,
        caption: m.caption,
        imageUrl: m.imageUrl,
        side: 'buy' as const,
        shares,
        avgPrice: round2(total / shares),
        total,
        at: ago(minutes),
      },
      change24h: changeOf(m),
      holderNumber: m.holders,
      rankBefore: 42,
      rankAfter: 42,
      questsDone: 1,
      questsTotal: 3,
      questReward: 300,
      alertOn: true,
    };
  });

/** The demo trader has the design's portfolio. Everyone else starts with 10,000 coins, no more. */
function open(demo: boolean) {
  const memes = market(demo);
  return {
    demo,
    balance: demo ? 11269.25 : START,
    memes,
    /** memeId → shares and what they cost in total. */
    positions: new Map<string, { shares: number; cost: number }>(
      demo
        ? [...PAST].sort((a, b) => b[2] - a[2]).map(([id, shares, cost]) => [id, { shares, cost }])
        : [],
    ),
    trades: demo ? demoTrades(memes) : [],
    /** Idempotency key → trade id, so a retry never trades twice. */
    tradeKeys: new Map<string, string>(),
    /** Newcomers join the ranking near the bottom, with their first trade. */
    rankToday: demo ? 42 : 97,
    /** Net worth at 00:00 IST. Today's gain and the leaderboard count from here. */
    dayOpen: demo ? 16182 : START,
    questsDone: demo ? 2 : 0,
    streakDays: demo ? 4 : 1,
    following: new Set(demo ? ['chai_trader', 'cover_drive'] : []),
    blocked: new Map<string, AvatarColor>(demo ? [['spam_lord_99', 'orange']] : []),
    prefs: { holdingsMove: true, listingResult: true, dailyBonus: false } as NotificationPrefs,
    uploads: new Map<string, string>(),
    listings: new Map<
      string,
      { listing: Listing; caption: string; imageKey: string; at: number }
    >(),
    listingsLeft: demo ? 2 : 3,
    activity: demo ? demoActivity() : [],
  };
}

export const world = open(SecureStore.getItem(DEMO_KEY) === 'yes');

/** Signing in starts the mock server over for that account. */
export function openAccount(demo: boolean) {
  SecureStore.setItem(DEMO_KEY, demo ? 'yes' : 'no');
  Object.assign(world, open(demo));
}

/** Coins plus what every holding would pay if it were sold now, along the curve. */
export function netWorth(): number {
  let total = world.balance;
  for (const [memeId, { shares }] of world.positions) {
    const m = world.memes.find((x) => x.id === memeId);
    if (m) total += saleOf(m.supply, shares);
  }
  return round2(total);
}

/** The one number behind Home, Portfolio and the leaderboard. */
export const gainToday = () => round1((netWorth() / world.dayOpen - 1) * 100);

export function changeOf(m: WorldMeme): number {
  return round1((priceAt(m.supply) / m.open - 1) * 100);
}

/** An empty creatorName means it is yours; `me` is your current name. */
export function memeCard(m: WorldMeme, me: string): Meme {
  return {
    id: m.id,
    caption: m.caption,
    creatorName: m.creatorName || me,
    imageUrl: m.imageUrl,
    price: priceAt(m.supply),
    change24h: changeOf(m),
    spark: m.history['1D'].filter((_, i, all) => i % 4 === 0 || i === all.length - 1),
    buy10Cost: costOf(m.supply, 10),
  };
}

export const visibleMemes = () => world.memes.filter((m) => !world.blocked.has(m.creatorName));

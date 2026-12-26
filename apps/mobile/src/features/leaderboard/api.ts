import { Leaderboard, type LeaderboardTab } from '@memex/shared';
import { currentUser } from '@/features/auth/session';
import { round1 } from '@/mocks/curve';
import { respond } from '@/mocks/respond';
import { gainToday, world } from '@/mocks/world';

const TOP = [
  'dalal_doge',
  'stonks_guru',
  'meme_mehta',
  'bullish_bunty',
  'chai_trader',
  'paper_hands',
  'sip_sipper',
  'nifty_ninja',
  'cover_drive',
  'git_blame',
];
const TODAY = [38.4, 31, 27.2, 22.9, 19.5, 17.1, 15.8, 14, 13.2, 12.6];
const FRIENDS: [string, number][] = [
  ['dalal_doge', 38.4],
  ['chai_trader', 19.5],
  ['cover_drive', 13.2],
  ['kaapi_king', 2.7],
];
const FIRST = ['desi', 'moon', 'filmy', 'auto', 'monsoon', 'pixel', 'laddu', 'metro', 'rocket'];
const LAST = [
  'trader',
  'bhai',
  'wala',
  'memer',
  'baba',
  'panda',
  'singham',
  'yaar',
  'boss',
  'uncle',
];

const filler = (rank: number) =>
  `${FIRST[(rank * 7) % FIRST.length]}_${LAST[(rank * 3) % LAST.length]}${rank}`;

/** The top 100: the names in the design first, then made-up ones sliding down to about zero. */
function top100(scale: number, you: { rank: number; gainPct: number; username: string }) {
  return Array.from({ length: 100 }, (_, i) => {
    const rank = i + 1;
    if (rank === you.rank) return { ...you, isYou: true };
    // Straight lines from #10 to you, and from you to #100.
    const gain =
      TODAY[i] ??
      (rank < you.rank
        ? you.gainPct + 0.3 + ((12 - you.gainPct) * (you.rank - rank)) / (you.rank - 10)
        : (you.gainPct * (100 - rank)) / (100 - you.rank));
    const username = TOP[i] ?? (rank === you.rank - 1 ? 'kaapi_king' : filler(rank));
    return { rank, username, gainPct: round1(gain * scale), isYou: false };
  });
}

// MOCK(brick-6) GET /leaderboard?tab=
export const fetchLeaderboard = (tab: LeaderboardTab) =>
  respond(
    Leaderboard,
    () => {
      const username = currentUser()?.username ?? 'you';
      const gain = gainToday();
      const blocked = (name: string) => world.blocked.has(name);
      if (tab === 'friends') {
        const all = [...FRIENDS, [username, gain] as [string, number]]
          .filter(([name]) => !blocked(name))
          .sort((a, b) => b[1] - a[1])
          .map(([name, gainPct], i) => ({
            rank: i + 1,
            username: name,
            gainPct,
            isYou: name === username,
          }));
        const at = all.findIndex((e) => e.isYou);
        const next = all[at - 1];
        return {
          entries: all,
          you: {
            rank: at + 1,
            gainPct: gain,
            next: next
              ? {
                  rank: next.rank,
                  username: next.username,
                  gapPct: round1(next.gainPct - gain),
                  progress: Math.min(1, Math.max(0, gain / next.gainPct)),
                }
              : null,
          },
        };
      }
      const today = tab === 'today';
      const rank = today ? world.rankToday : 58;
      const gainPct = today ? gain : 69;
      const entries = top100(today ? 1 : 9, {
        rank,
        gainPct: today ? gainPct : gainPct / 9,
        username,
      }).map((e) => (e.isYou ? { ...e, gainPct } : e));
      const next = entries[rank - 2]!;
      return {
        entries,
        you: {
          rank,
          gainPct,
          next: {
            rank: next.rank,
            username: next.username,
            gapPct: round1(next.gainPct - gainPct),
            progress: 0.72,
          },
        },
      };
    },
    () => ({ entries: [], you: null }),
  );

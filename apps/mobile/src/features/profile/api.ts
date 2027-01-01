import { Profile } from '@memex/shared';
import { currentUser } from '@/features/auth/session';
import { fetchPortfolio } from '@/features/portfolio/api';
import { respond } from '@/mocks/respond';

// MOCK(brick-6) GET /me/profile. Only the name, the colour and the first trade are real.
export async function fetchProfile() {
  const { hasTraded } = await fetchPortfolio();
  return respond(Profile, () => ({
    username: currentUser()?.username ?? 'you',
    avatarColor: currentUser()?.avatarColor ?? 'violet',
    level: 1,
    levelName: 'New trader',
    levelProgress: 0,
    xpToNext: 500,
    followers: 0,
    following: 0,
    bestRank: null,
    streakDays: 1,
    streakGoal: 7,
    streakFreezes: 1,
    badges: [
      { id: 'first_trade', label: 'First trade', earned: hasTraded, progress: null },
      { id: 'first_ipo', label: 'First IPO', earned: false, progress: null },
      { id: 'streak_7', label: '7-day streak', earned: false, progress: { done: 1, total: 7 } },
      { id: 'top_10', label: 'Top 10 day', earned: false, progress: null },
    ],
  }));
}

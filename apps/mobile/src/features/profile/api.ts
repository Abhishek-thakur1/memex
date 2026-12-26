import { Profile, User, type ProfileUpdateRequest } from '@memex/shared';
import { currentUser } from '@/features/auth/session';
import { respond } from '@/mocks/respond';
import { world } from '@/mocks/world';

// MOCK(brick-6) GET /me/profile
export const fetchProfile = () =>
  respond(Profile, () => ({
    username: currentUser()?.username ?? 'you',
    avatarColor: currentUser()?.avatarColor ?? 'violet',
    ...(world.demo
      ? { level: 3, levelName: 'Swing trader', levelProgress: 0.62, xpToNext: 380 }
      : { level: 1, levelName: 'New trader', levelProgress: 0, xpToNext: 500 }),
    followers: world.demo ? 128 : 0,
    following: (world.demo ? 39 : 0) + world.following.size,
    bestRank: world.demo ? 12 : world.trades.length > 0 ? world.rankToday : null,
    streakDays: world.streakDays,
    streakGoal: 7,
    streakFreezes: 1,
    badges: [
      { id: 'first_trade', label: 'First trade', earned: world.trades.length > 0, progress: null },
      {
        id: 'first_ipo',
        label: 'First IPO',
        earned: world.memes.some((m) => m.creatorName === ''),
        progress: null,
      },
      {
        id: 'streak_7',
        label: '7-day streak',
        earned: false,
        progress: { done: world.streakDays, total: 7 },
      },
      { id: 'top_10', label: 'Top 10 day', earned: false, progress: null },
    ],
  }));

// MOCK(brick-1) PATCH /me/profile
export const updateProfile = ({ username, avatarColor }: ProfileUpdateRequest) =>
  respond(User, () => ({ id: currentUser()?.id ?? 'me', username, avatarColor }));

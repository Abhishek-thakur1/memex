import { Profile, User, type ProfileUpdateRequest } from '@memex/shared';
import { currentUser } from '@/features/auth/session';
import { respond } from '@/mocks/respond';
import { world } from '@/mocks/world';

// MOCK(brick-6) GET /me/profile
export const fetchProfile = () =>
  respond(Profile, () => ({
    username: currentUser()?.username ?? 'you',
    avatarColor: currentUser()?.avatarColor ?? 'violet',
    level: 3,
    levelName: 'Swing trader',
    levelProgress: 0.62,
    xpToNext: 380,
    followers: 128,
    following: 39 + world.following.size,
    bestRank: 12,
    streakDays: 4,
    streakGoal: 7,
    streakFreezes: 1,
    badges: [
      { id: 'first_trade', label: 'First trade', earned: true, progress: null },
      { id: 'first_ipo', label: 'First IPO', earned: true, progress: null },
      { id: 'streak_7', label: '7-day streak', earned: false, progress: { done: 4, total: 7 } },
      { id: 'top_10', label: 'Top 10 day', earned: false, progress: null },
    ],
  }));

// MOCK(brick-1) PATCH /me/profile
export const updateProfile = ({ username, avatarColor }: ProfileUpdateRequest) =>
  respond(User, () => ({ id: 'me', username, avatarColor }));

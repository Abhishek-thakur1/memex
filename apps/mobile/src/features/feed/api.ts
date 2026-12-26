import { Feed, FollowResponse, type FeedTab } from '@memex/shared';
import { currentUser } from '@/features/auth/session';
import { respond } from '@/mocks/respond';
import { memeCard, visibleMemes, world } from '@/mocks/world';

const BUYERS = ['meme_mehta', 'sip_sipper', 'nifty_ninja', 'paper_hands'];

// MOCK(brick-7) GET /feed?tab=
export const fetchFeed = (tab: FeedTab) =>
  respond(
    Feed,
    () => {
      const user = currentUser();
      return visibleMemes()
        .filter((m) => tab === 'for_you' || world.following.has(m.creatorName))
        .sort((a, b) => b.likes - a.likes)
        .map((m, i) => ({
          ...memeCard(m, user?.username ?? 'you'),
          creatorColor: m.creatorName === '' ? (user?.avatarColor ?? 'violet') : m.creatorColor,
          following: world.following.has(m.creatorName),
          mine: m.creatorName === '',
          holders: m.holders,
          likes: m.likes,
          liked: m.liked,
          lastTrade:
            m.holders === 0
              ? null
              : {
                  username: BUYERS[i % BUYERS.length]!,
                  shares: [50, 10, 25, 100][i % 4]!,
                  at: new Date(Date.now() - i * 4 * 60_000).toISOString(),
                },
        }));
    },
    () => [],
  );

// MOCK(brick-7) PUT or DELETE /users/:username/follow
export const setFollow = (username: string, following: boolean) =>
  respond(FollowResponse, () => {
    if (following) world.following.add(username);
    else world.following.delete(username);
    return { following };
  });

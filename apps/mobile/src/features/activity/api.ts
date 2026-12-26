import { ActivityList } from '@memex/shared';
import { respond } from '@/mocks/respond';
import { world } from '@/mocks/world';

// MOCK(brick-7) GET /activity. Opening it marks everything as read for next time.
export const fetchActivity = () =>
  respond(
    ActivityList,
    () => {
      const items = world.activity
        .filter((a) => a.kind !== 'followed' || !world.blocked.has(a.username))
        .map((a) =>
          a.kind === 'followed' ? { ...a, followingBack: world.following.has(a.username) } : a,
        );
      world.activity = world.activity.map((a) => ({ ...a, unread: false }));
      return items;
    },
    () => [],
  );

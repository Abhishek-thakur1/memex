import { BlockedUsers, NotificationPrefs, Ok } from '@memex/shared';
import { signOut } from '@/features/auth/api';
import { respond } from '@/mocks/respond';
import { world } from '@/mocks/world';

// MOCK(brick-6) GET /me/notifications
export const fetchPrefs = () => respond(NotificationPrefs, () => world.prefs);

// MOCK(brick-6) PUT /me/notifications
export const savePrefs = (prefs: NotificationPrefs) =>
  respond(NotificationPrefs, () => (world.prefs = prefs));

// MOCK(brick-5) GET /me/blocks
export const fetchBlocked = () =>
  respond(
    BlockedUsers,
    () => [...world.blocked].map(([username, avatarColor]) => ({ username, avatarColor })),
    () => [],
  );

// MOCK(brick-5) PUT or DELETE /me/blocks/:username
export const setBlocked = (username: string, blocked: boolean) =>
  respond(Ok, () => {
    const color = world.memes.find((m) => m.creatorName === username)?.creatorColor ?? 'blue';
    if (blocked) world.blocked.set(username, color);
    else world.blocked.delete(username);
    return { ok: true as const };
  });

// MOCK(brick-5) DELETE /me. For now it only signs you out: the account stays on the server.
export const deleteAccount = async () => {
  await respond(Ok, () => ({ ok: true as const }));
  await signOut();
};

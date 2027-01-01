import type { AvatarColor, Listing, NotificationPrefs } from '@memex/shared';

/**
 * What the mock server still remembers: only the parts of later bricks. Coins, memes and trades are
 * real. Restarting the app or signing in again resets it. Only api.ts files may import this.
 */
const fresh = () => ({
  blocked: new Map<string, AvatarColor>(),
  prefs: { holdingsMove: true, listingResult: true, dailyBonus: false } as NotificationPrefs,
  listings: new Map<string, { listing: Listing; caption: string; at: number }>(),
  listingsLeft: 3,
});

export const world = fresh();

export const resetWorld = () => void Object.assign(world, fresh());

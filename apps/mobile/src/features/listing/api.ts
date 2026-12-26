import { Listing, ListingAllowance, UploadTicket, type ListingRequest } from '@memex/shared';
import { currentUser } from '@/features/auth/session';
import { ApiError } from '@/lib/apiClient';
import { respond } from '@/mocks/respond';
import { world } from '@/mocks/world';

const CHECK_MS = 3_500;

// MOCK(brick-5) GET /listings/allowance
export const fetchAllowance = () =>
  respond(ListingAllowance, () => ({ left: world.listingsLeft, perDay: 3, listPrice: 10 }));

// MOCK(brick-5) POST /uploads, then a PUT of the file to the S3 address it returns. The mock only
// remembers where the picture is on this phone.
export async function uploadImage(uri: string): Promise<string> {
  const { imageKey } = await respond(UploadTicket, () => ({
    imageKey: `img-${Date.now()}`,
    uploadUrl: 'mock://upload',
  }));
  world.uploads.set(imageKey, uri);
  return imageKey;
}

// MOCK(brick-5) POST /listings
export const createListing = ({ imageKey, caption }: ListingRequest) =>
  respond(Listing, () => {
    if (world.listingsLeft === 0) {
      throw new ApiError(429, 'DAILY_LIMIT', 'You’ve listed 3 memes today. Come back tomorrow.');
    }
    world.listingsLeft -= 1;
    const listing: Listing = {
      id: `l${Date.now()}`,
      status: 'checking',
      memeId: null,
      reason: null,
    };
    world.listings.set(listing.id, { listing, caption, imageKey, at: Date.now() });
    return listing;
  });

// MOCK(brick-5) GET /listings/:id. A caption with the word "reject" fails the check.
export const fetchListing = (id: string) =>
  respond(Listing, () => {
    const entry = world.listings.get(id);
    if (!entry) throw new ApiError(404, 'NOT_FOUND', 'That listing wasn’t found.');
    if (entry.listing.status !== 'checking' || Date.now() - entry.at < CHECK_MS) {
      return entry.listing;
    }
    if (/reject/i.test(entry.caption)) {
      entry.listing = {
        ...entry.listing,
        status: 'rejected',
        reason: 'It looks like it breaks the community rules on hateful content.',
      };
      return entry.listing;
    }
    const memeId = `m${entry.at}`;
    world.memes.unshift({
      id: memeId,
      caption: entry.caption,
      creatorName: '',
      creatorColor: currentUser()?.avatarColor ?? 'violet',
      imageUrl: world.uploads.get(entry.imageKey) ?? null,
      supply: 0,
      open: 10,
      holders: 0,
      likes: 0,
      liked: false,
      alertOn: true,
      history: { '1D': [10, 10], '1W': [10, 10], ALL: [10, 10] },
    });
    world.activity.unshift({
      id: `a${entry.at}`,
      kind: 'meme_listed',
      at: new Date().toISOString(),
      unread: true,
      memeId,
      caption: entry.caption,
    });
    entry.listing = { ...entry.listing, status: 'listed', memeId };
    return entry.listing;
  });

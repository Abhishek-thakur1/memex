import { Listing, ListingAllowance, UploadTicket, type ListingRequest } from '@memex/shared';
import { ApiError } from '@/lib/apiClient';
import { respond } from '@/mocks/respond';
import { world } from '@/mocks/world';

const CHECK_MS = 3_500;

// MOCK(brick-5) GET /listings/allowance
export const fetchAllowance = () =>
  respond(ListingAllowance, () => ({ left: world.listingsLeft, perDay: 3, listPrice: 10_000 }));

// MOCK(brick-5) POST /uploads, then a PUT of the file to the S3 address it returns. The mock
// keeps nothing.
export async function uploadImage(_uri: string): Promise<string> {
  const { imageKey } = await respond(UploadTicket, () => ({
    imageKey: `img-${Date.now()}`,
    uploadUrl: 'mock://upload',
  }));
  return imageKey;
}

// MOCK(brick-5) POST /listings
export const createListing = ({ caption }: ListingRequest) =>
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
    world.listings.set(listing.id, { listing, caption, at: Date.now() });
    return listing;
  });

// MOCK(brick-5) GET /listings/:id. A caption with the word "reject" fails the check.
// Nothing really gets listed, so there is no meme to open at the end.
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
    entry.listing = { ...entry.listing, status: 'listed' };
    return entry.listing;
  });

import { z } from 'zod';
import { Amount, Id } from './common.ts';
import { MemeTag } from './market.ts';

export const CAPTION_MAX = 120;
export const TAGS_MAX = 3;
export const IMAGE_MAX_PX = 1080;

/** GET /v1/listings/allowance */
export const ListingAllowance = z.object({
  left: z.number().int().nonnegative(),
  perDay: z.number().int().positive(),
  listPrice: Amount,
});
export type ListingAllowance = z.infer<typeof ListingAllowance>;

/** POST /v1/uploads: where to PUT the image. It goes straight to S3, never through the API. */
export const UploadTicket = z.object({ imageKey: Id, uploadUrl: z.string().min(1) });
export type UploadTicket = z.infer<typeof UploadTicket>;

/** POST /v1/listings, after the image is uploaded */
export const ListingRequest = z.object({
  imageKey: Id,
  caption: z.string().trim().min(1).max(CAPTION_MAX),
  tags: z.array(MemeTag).max(TAGS_MAX),
});
export type ListingRequest = z.infer<typeof ListingRequest>;

/** GET /v1/listings/:id. Nothing is listed until the safety check has passed. */
export const Listing = z.object({
  id: Id,
  status: z.enum(['checking', 'listed', 'rejected']),
  /** Set once listed. */
  memeId: Id.nullable(),
  /** Why it was rejected, in words for the person who posted it. */
  reason: z.string().nullable(),
});
export type Listing = z.infer<typeof Listing>;

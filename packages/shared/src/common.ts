import { z } from 'zod';

/**
 * An amount of virtual coins, already worked out and rounded to 2 decimals by the server.
 * For showing only: never add, subtract or multiply these on the client.
 */
export const Coins = z.number();

/** Virtual coins in whole units of 1/1000 coin, as in curve.ts. Negative for a loss. */
export const Amount = z.int();

/** Where the next page starts. Null on the last page. */
export const Cursor = z.string().min(1).max(200);

export const Id = z.string().min(1);
export const Timestamp = z.iso.datetime();

/** Lowercase only, so two traders can never differ just by a capital letter. */
export const Username = z
  .string()
  .regex(/^[a-z0-9_]{3,20}$/, '3 to 20 characters: small letters, numbers, underscores');

/** Names, not hex values, so the app's theme owns the actual colours. */
export const AvatarColor = z.enum(['violet', 'green', 'blue', 'orange', 'pink', 'yellow']);
export type AvatarColor = z.infer<typeof AvatarColor>;

/** For POST, PUT and DELETE routes with nothing to say beyond "it worked". */
export const Ok = z.object({ ok: z.literal(true) });
export type Ok = z.infer<typeof Ok>;

import { z } from 'zod';

// Docker Compose passes a setting you left out as an empty string.
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === '' ? undefined : v), schema.optional());
const secret = z.string().min(32, 'Use at least 32 characters: openssl rand -base64 48');

// Every setting the server needs, checked once at startup.
// A missing or malformed value stops the process with a clear error.
const Env = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
    DATABASE_URL: z.url(),
    REDIS_URL: z.url(),

    /** Signs access tokens. Changing it only makes apps refresh. */
    JWT_SECRET: secret,
    /** Mixed into the stored hash of every sign-in code. */
    OTP_PEPPER: secret,

    SMTP_HOST: z.string().min(1),
    SMTP_PORT: z.coerce.number().int().positive(),
    SMTP_USER: optional(z.string()),
    SMTP_PASS: optional(z.string()),
    MAIL_FROM: z.string().min(3),

    /** The one account that signs in with a fixed code, for Google Play's reviewers. */
    PLAY_REVIEW_EMAIL: optional(z.email().toLowerCase()),
    PLAY_REVIEW_CODE: optional(z.string().regex(/^\d{6}$/, 'Must be 6 digits')),
  })
  .refine((e) => e.JWT_SECRET !== e.OTP_PEPPER, {
    path: ['OTP_PEPPER'],
    message: 'Must be different from JWT_SECRET',
  })
  .refine((e) => (e.SMTP_USER === undefined) === (e.SMTP_PASS === undefined), {
    path: ['SMTP_PASS'],
    message: 'Set both SMTP_USER and SMTP_PASS, or neither',
  })
  .refine((e) => (e.PLAY_REVIEW_EMAIL === undefined) === (e.PLAY_REVIEW_CODE === undefined), {
    path: ['PLAY_REVIEW_CODE'],
    message: 'Set both PLAY_REVIEW_EMAIL and PLAY_REVIEW_CODE, or neither',
  });

export type Env = z.infer<typeof Env>;

const parsed = Env.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment:', z.prettifyError(parsed.error));
  process.exit(1);
}

export const env: Env = parsed.data;
export const isProd = env.NODE_ENV === 'production';

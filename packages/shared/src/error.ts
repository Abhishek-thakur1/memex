import { z } from 'zod';

// The one error shape every API response uses: { error: { code, message } }
export const ErrorResponse = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});

export type ErrorResponse = z.infer<typeof ErrorResponse>;

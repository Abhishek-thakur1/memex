import type { z } from 'zod';

/** An error the client is meant to see: its message goes out as it is. */
export class AppError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

/** Checks a request's body or query. The first problem becomes a 400 the app can show. */
export function parse<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  throw new AppError(
    400,
    'INVALID_REQUEST',
    result.error.issues[0]?.message ?? 'That request isn’t valid.',
  );
}

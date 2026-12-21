import { z } from 'zod';

const DependencyStatus = z.enum(['ok', 'down']);

// GET /v1/health: 200 when everything is up, 503 ("degraded") when a dependency is down.
export const HealthResponse = z.object({
  status: z.enum(['ok', 'degraded']),
  db: DependencyStatus,
  redis: DependencyStatus,
  time: z.iso.datetime(),
});

export type HealthResponse = z.infer<typeof HealthResponse>;

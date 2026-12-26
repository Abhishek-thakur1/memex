import { useSyncExternalStore } from 'react';
import type { z } from 'zod';
import { ApiError } from '@/lib/apiClient';

/** How every mock answers. Switch it from the style guide to see the other states. */
export const MOCK_MODES = ['normal', 'slow', 'empty', 'error'] as const;
export type MockMode = (typeof MOCK_MODES)[number];

let mode: MockMode = 'normal';
const listeners = new Set<() => void>();

export function setMockMode(next: MockMode) {
  mode = next;
  listeners.forEach((l) => l());
}

export const useMockMode = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => mode,
  );

const FASTEST = 300;
const SLOWEST = 600;

/** 300 to 600 ms, whatever Math.random returns. One emulator gave huge numbers: endless waits. */
export function mockDelay(random = Math.random()): number {
  const ms = FASTEST + random * (SLOWEST - FASTEST);
  return Number.isNaN(ms) ? SLOWEST : Math.min(SLOWEST, Math.max(FASTEST, ms));
}

/**
 * Answers like the real API: after 300 to 600 ms, checked against the shared schema, or with an
 * ApiError. `empty` is what a brand-new account would get.
 */
export async function respond<T>(
  schema: z.ZodType<T>,
  answer: () => T,
  empty?: () => T,
): Promise<T> {
  await new Promise((r) => setTimeout(r, mode === 'slow' ? 4000 : mockDelay()));
  if (mode === 'error') throw new ApiError(503, 'UNAVAILABLE', 'Can’t reach MemeX right now.');
  return schema.parse(mode === 'empty' && empty ? empty() : answer());
}

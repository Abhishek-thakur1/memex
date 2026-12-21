import * as SecureStore from 'expo-secure-store';
import { ErrorResponse } from '@memex/shared';

export const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/v1';
const ACCESS_KEY = 'memex.access';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    /** The parsed response body, if there was one (e.g. /health sends one with its 503). */
    public body: unknown = null,
  ) {
    super(message);
  }
}

export const tokens = {
  get: () => SecureStore.getItemAsync(ACCESS_KEY),
  set: (t: string) => SecureStore.setItemAsync(ACCESS_KEY, t),
  clear: () => SecureStore.deleteItemAsync(ACCESS_KEY),
};

type Options = { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown; auth?: boolean };

export async function api<T>(
  path: string,
  { method = 'GET', body, auth = true }: Options = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const t = await tokens.get();
    if (t) headers.Authorization = `Bearer ${t}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  // TODO (M1): on 401, call /auth/refresh once, then retry.
  if (!res.ok) {
    const json: unknown = await res.json().catch(() => null);
    const err = ErrorResponse.safeParse(json);
    throw err.success
      ? new ApiError(res.status, err.data.error.code, err.data.error.message, json)
      : new ApiError(res.status, 'UNKNOWN', res.statusText || `HTTP ${res.status}`, json);
  }
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

import * as SecureStore from 'expo-secure-store';
import { ErrorResponse, Tokens } from '@memex/shared';

export const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/v1';
/** A picture's address. The API sends a path for the ones it serves itself. */
export const imageUri = (url: string) =>
  url.startsWith('/') ? BASE_URL.replace(/\/v1\/?$/, '') + url : url;

const REFRESH_KEY = 'memex.refresh';
const TIMEOUT = 15_000;

export class ApiError extends Error {
  constructor(
    /** 0 when no answer came back at all. */
    public status: number,
    public code: string,
    message: string,
    /** The parsed response body, if there was one (e.g. /health sends one with its 503). */
    public body: unknown = null,
  ) {
    super(message);
  }
}

type Options = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean;
  timeout?: number;
};

/** In memory only: it lasts 15 minutes, and the refresh token gets a new one after a restart. */
let access: string | null = null;
/** Goes up at every sign-in and sign-out, so an answer meant for the last session is dropped. */
let session = 0;
let renewing: Promise<void> | null = null;
let onLost: () => void = () => {};

export const tokens = {
  refresh: () => SecureStore.getItemAsync(REFRESH_KEY),
  /** After signing in. */
  start: async (next: Tokens) => {
    session++;
    renewing = null;
    access = next.accessToken;
    await SecureStore.setItemAsync(REFRESH_KEY, next.refreshToken);
  },
  clear: async () => {
    session++;
    renewing = null;
    access = null;
    await SecureStore.deleteItemAsync(REFRESH_KEY);
  },
  /** Called when the server no longer accepts the refresh token. */
  onLost: (listener: () => void) => {
    onLost = listener;
  },
};

async function send(
  path: string,
  { method = 'GET', body, timeout = TIMEOUT }: Options,
  token?: string,
) {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeout);
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: abort.signal,
    });
    const json: unknown = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, json };
  } catch {
    throw new ApiError(0, 'OFFLINE', 'Can’t reach MemeX. Check your connection and try again.');
  } finally {
    clearTimeout(timer);
  }
}

function toError({ status, json }: { status: number; json: unknown }): ApiError {
  const err = ErrorResponse.safeParse(json);
  return err.success
    ? new ApiError(status, err.data.error.code, err.data.error.message, json)
    : new ApiError(status, 'UNKNOWN', 'Something went wrong. Try again.', json);
}

/** Swaps the refresh token for new ones. Only a refusal ends the session: being offline doesn't. */
async function renew(): Promise<void> {
  const mine = session;
  const refreshToken = await tokens.refresh();
  const res = refreshToken
    ? await send('/auth/refresh', { method: 'POST', body: { refreshToken } })
    : { ok: false, status: 401, json: null };
  if (mine !== session) throw new ApiError(401, 'SESSION_ENDED', 'You’ve been signed out.');
  if (!res.ok) {
    if (res.status === 401) onLost();
    throw toError(res);
  }
  const next = Tokens.parse(res.json);
  // Saved before it is used: if the app is killed here, the next start has the newest token.
  await SecureStore.setItemAsync(REFRESH_KEY, next.refreshToken);
  if (mine !== session) {
    // Signed out while saving. Don't leave the token behind.
    if (access === null) await SecureStore.deleteItemAsync(REFRESH_KEY);
    throw new ApiError(401, 'SESSION_ENDED', 'You’ve been signed out.');
  }
  access = next.accessToken;
}

/** One refresh at a time: requests that fail together all wait for the same one. */
function renewOnce(): Promise<void> {
  if (renewing) return renewing;
  const current: Promise<void> = renew().finally(() => {
    if (renewing === current) renewing = null;
  });
  renewing = current;
  return current;
}

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const auth = options.auth ?? true;
  if (auth && access === null) await renewOnce();
  const used = access;
  let res = await send(path, options, auth && used !== null ? used : undefined);
  if (auth && res.status === 401) {
    // Another request may have fetched a new token while this one was on its way.
    if (access === used) await renewOnce();
    res = await send(path, options, access ?? undefined);
  }
  if (!res.ok) throw toError(res);
  return res.json as T;
}

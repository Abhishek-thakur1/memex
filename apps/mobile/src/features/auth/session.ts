import { useSyncExternalStore } from 'react';
import * as SecureStore from 'expo-secure-store';
import { User, type Session } from '@memex/shared';
import { tokens } from '@/lib/apiClient';

const USER_KEY = 'memex.user';
const REFRESH_KEY = 'memex.refresh';

/** Read once, synchronously, so the app opens on the right screen without a flash. */
function load(): User | null {
  try {
    const stored = SecureStore.getItem(USER_KEY);
    const parsed = stored === null ? null : User.safeParse(JSON.parse(stored));
    return parsed?.success ? parsed.data : null;
  } catch {
    return null;
  }
}

let user = load();
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const change = (next: User | null) => {
  user = next;
  listeners.forEach((l) => l());
};

/** Who is signed in, or null. Screens re-render when it changes. */
export const useSession = () => useSyncExternalStore(subscribe, () => user);
export const currentUser = () => user;

export async function startSession(session: Session) {
  await tokens.set(session.accessToken);
  await SecureStore.setItemAsync(REFRESH_KEY, session.refreshToken);
  await saveUser(session.user);
}

export async function saveUser(next: User) {
  await SecureStore.setItemAsync(USER_KEY, JSON.stringify(next));
  change(next);
}

export async function endSession() {
  await Promise.all([
    tokens.clear(),
    SecureStore.deleteItemAsync(REFRESH_KEY),
    SecureStore.deleteItemAsync(USER_KEY),
  ]);
  change(null);
}

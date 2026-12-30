import { useSyncExternalStore } from 'react';
import * as SecureStore from 'expo-secure-store';
import { User, type Session } from '@memex/shared';
import { tokens } from '@/lib/apiClient';

const USER_KEY = 'memex.user';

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

/** Calls `listener` each time someone is signed out, whatever the reason. */
export const onSignedOut = (listener: () => void) => {
  const stop = subscribe(() => {
    if (user === null) listener();
  });
  return () => void stop();
};

export async function startSession(session: Session) {
  await tokens.start(session);
  await saveUser(session.user);
}

export async function saveUser(next: User) {
  await SecureStore.setItemAsync(USER_KEY, JSON.stringify(next));
  change(next);
}

export async function endSession() {
  await Promise.all([tokens.clear(), SecureStore.deleteItemAsync(USER_KEY)]);
  change(null);
}

tokens.onLost(() => void endSession());

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { NotificationPrefs } from '@memex/shared';
import { endSession } from '@/features/auth/session';
import { deleteAccount, fetchBlocked, fetchPrefs, savePrefs, setBlocked, signOut } from './api';

export const settingsKeys = { prefs: ['notifications'] as const, blocked: ['blocks'] as const };

export const usePrefs = () => useQuery({ queryKey: settingsKeys.prefs, queryFn: fetchPrefs });

/** Moves the switch at once, and moves it back if saving fails. */
export function useSavePrefs() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: savePrefs,
    onMutate: async (next: NotificationPrefs) => {
      await client.cancelQueries({ queryKey: settingsKeys.prefs });
      const before = client.getQueryData<NotificationPrefs>(settingsKeys.prefs);
      client.setQueryData(settingsKeys.prefs, next);
      return before;
    },
    onError: (_error, _next, before) => client.setQueryData(settingsKeys.prefs, before),
  });
}

export const useBlocked = () => useQuery({ queryKey: settingsKeys.blocked, queryFn: fetchBlocked });

/** Blocking changes every list with memes or traders in it, so everything is fetched again. */
export function useSetBlocked() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ username, blocked }: { username: string; blocked: boolean }) =>
      setBlocked(username, blocked),
    onSuccess: () => client.invalidateQueries(),
  });
}

function useLeave(request: () => Promise<unknown>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: request,
    onSuccess: async () => {
      await endSession();
      client.clear();
    },
  });
}
export const useSignOut = () => useLeave(signOut);
export const useDeleteAccount = () => useLeave(deleteAccount);

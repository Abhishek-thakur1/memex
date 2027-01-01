import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ActivityItem } from '@memex/shared';
import { activityKeys } from '@/features/activity/hooks';
import { setFollow } from './api';

/** Follow or unfollow. The button changes at once. */
export function useFollow() {
  const client = useQueryClient();
  const show = (username: string, following: boolean) =>
    client.setQueryData<ActivityItem[]>(activityKeys.all, (items) =>
      items?.map((a) =>
        a.kind === 'followed' && a.username === username ? { ...a, followingBack: following } : a,
      ),
    );
  return useMutation({
    mutationFn: ({ username, following }: { username: string; following: boolean }) =>
      setFollow(username, following),
    onMutate: ({ username, following }) => show(username, following),
    onError: (_error, { username, following }) => show(username, !following),
  });
}

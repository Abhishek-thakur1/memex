import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ActivityItem, FeedItem, FeedTab } from '@memex/shared';
import { activityKeys } from '@/features/activity/hooks';
import { setLike } from '@/features/market/api';
import { marketKeys } from '@/features/market/hooks';
import { fetchFeed, setFollow } from './api';

export const feedKeys = {
  all: ['feed'] as const,
  tab: (tab: FeedTab) => ['feed', tab] as const,
};

export const useFeed = (tab: FeedTab) =>
  useQuery({ queryKey: feedKeys.tab(tab), queryFn: () => fetchFeed(tab) });

/**
 * Follow or unfollow. The button changes at once everywhere it shows. The Following tab keeps its
 * cards until it is next opened, so nothing vanishes under a finger.
 */
export function useFollow() {
  const client = useQueryClient();
  const show = (username: string, following: boolean) => {
    client.setQueriesData<FeedItem[]>({ queryKey: feedKeys.all }, (items) =>
      items?.map((m) => (m.creatorName === username ? { ...m, following } : m)),
    );
    client.setQueryData<ActivityItem[]>(activityKeys.all, (items) =>
      items?.map((a) =>
        a.kind === 'followed' && a.username === username ? { ...a, followingBack: following } : a,
      ),
    );
  };
  return useMutation({
    mutationFn: ({ username, following }: { username: string; following: boolean }) =>
      setFollow(username, following),
    onMutate: ({ username, following }) => show(username, following),
    onError: (_error, { username, following }) => show(username, !following),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: feedKeys.all, refetchType: 'none' });
      void client.invalidateQueries({ queryKey: ['profile'] });
      void client.invalidateQueries({ queryKey: ['leaderboard'] });
    },
  });
}

/** Liking from the feed, where the same meme can be on both tabs. */
export function useFeedLike() {
  const client = useQueryClient();
  const show = (id: string, liked: boolean) =>
    client.setQueriesData<FeedItem[]>({ queryKey: feedKeys.all }, (items) =>
      items?.map((m) =>
        m.id === id && m.liked !== liked ? { ...m, liked, likes: m.likes + (liked ? 1 : -1) } : m,
      ),
    );
  return useMutation({
    mutationFn: ({ id, liked }: { id: string; liked: boolean }) => setLike(id, liked),
    onMutate: ({ id, liked }) => show(id, liked),
    onError: (_error, { id, liked }) => show(id, !liked),
    onSuccess: (_answer, { id }) => client.invalidateQueries({ queryKey: marketKeys.detail(id) }),
  });
}

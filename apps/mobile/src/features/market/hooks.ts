import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MarketTab, MemeDetail, ReportReason } from '@memex/shared';
import { fetchMeme, fetchMemes, reportMeme, setLike } from './api';

export const marketKeys = {
  lists: ['memes'] as const,
  list: (tab: MarketTab) => ['memes', tab] as const,
  detail: (id: string) => ['meme', id] as const,
};

export const useMemes = (tab: MarketTab) =>
  useQuery({ queryKey: marketKeys.list(tab), queryFn: () => fetchMemes(tab) });

export const useMeme = (id: string) =>
  useQuery({ queryKey: marketKeys.detail(id), queryFn: () => fetchMeme(id) });

/** Shows the like at once, and takes it back if the server says no. */
export function useLike(id: string) {
  const client = useQueryClient();
  const key = marketKeys.detail(id);
  return useMutation({
    mutationFn: (liked: boolean) => setLike(id, liked),
    onMutate: async (liked) => {
      await client.cancelQueries({ queryKey: key });
      const before = client.getQueryData<MemeDetail>(key);
      if (before && before.liked !== liked) {
        client.setQueryData(key, { ...before, liked, likes: before.likes + (liked ? 1 : -1) });
      }
      return before;
    },
    onError: (_error, _liked, before) => {
      if (before) client.setQueryData(key, before);
    },
    onSuccess: (answer) => {
      client.setQueryData<MemeDetail>(key, (now) => now && { ...now, ...answer });
      void client.invalidateQueries({ queryKey: ['feed'] });
    },
  });
}

export const useReport = (id: string) =>
  useMutation({ mutationFn: (reason: ReportReason) => reportMeme(id, reason) });

import { useQuery } from '@tanstack/react-query';
import { fetchMeme, fetchMemes } from './api';
import type { MarketTab } from './types';

export const marketKeys = {
  list: (tab: MarketTab) => ['memes', tab] as const,
  detail: (id: string) => ['meme', id] as const,
};

export const useMemes = (tab: MarketTab) =>
  useQuery({ queryKey: marketKeys.list(tab), queryFn: () => fetchMemes(tab) });

export const useMeme = (id: string) =>
  useQuery({ queryKey: marketKeys.detail(id), queryFn: () => fetchMeme(id) });

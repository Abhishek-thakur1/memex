import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import type {
  HistoryRange,
  MemePage,
  MemeSort,
  MemeSummary,
  MemeView,
  PriceHistory,
  ReportReason,
} from '@memex/shared';
import { usePollInterval } from '@/lib/focus';
import { fetchMeme, fetchMemes, fetchPrices, reportMeme, setLike } from './api';

export const marketKeys = {
  lists: ['memes'] as const,
  list: (sort: MemeSort) => ['memes', sort] as const,
  detail: (id: string) => ['meme', id] as const,
  prices: (id: string, range: HistoryRange, supply: number) =>
    ['prices', id, range, supply] as const,
};

type Pages = InfiniteData<MemePage, string | null>;

/** All loaded pages as one list. A meme that moved between two pages shows once. */
const toList = ({ pages }: Pages): MemeSummary[] => [
  ...new Map(pages.flatMap((p) => p.items).map((m) => [m.id, m])).values(),
];

export const useMemes = (sort: MemeSort) =>
  useInfiniteQuery({
    queryKey: marketKeys.list(sort),
    queryFn: ({ pageParam }) => fetchMemes(sort, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    select: toList,
  });

/** Asks again every 5 seconds while its screen is open. */
export const useMeme = (id: string) =>
  useQuery({
    queryKey: marketKeys.detail(id),
    queryFn: () => fetchMeme(id),
    refetchInterval: usePollInterval(),
  });

const toPrices = (history: PriceHistory) => history.points.map((p) => p.price);

/** The chart. The supply is in the key, so a trade by anyone draws it again at once. */
export const usePrices = (id: string, range: HistoryRange, supply: number | undefined) =>
  useQuery({
    queryKey: marketKeys.prices(id, range, supply ?? 0),
    queryFn: () => fetchPrices(id, range),
    enabled: supply !== undefined,
    select: toPrices,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });

/** Shows a like at once wherever the meme is, and takes it back if the server says no. */
export function useLike() {
  const client = useQueryClient();
  const show = (id: string, liked: boolean, likes?: number) => {
    const change = <T extends MemeSummary>(m: T): T =>
      m.id !== id || (m.liked === liked && likes === undefined)
        ? m
        : { ...m, liked, likes: likes ?? m.likes + (liked ? 1 : -1) };
    client.setQueryData<MemeView>(marketKeys.detail(id), (m) => m && change(m));
    client.setQueriesData<Pages>(
      { queryKey: marketKeys.lists },
      (data) =>
        data && {
          ...data,
          pages: data.pages.map((page) => ({ ...page, items: page.items.map(change) })),
        },
    );
  };
  return useMutation({
    mutationFn: ({ id, liked }: { id: string; liked: boolean }) => setLike(id, liked),
    onMutate: async ({ id, liked }) => {
      // An answer already on its way would show the old like again.
      await client.cancelQueries({ queryKey: marketKeys.detail(id) });
      show(id, liked);
    },
    onError: (_error, { id, liked }) => show(id, !liked),
    onSuccess: (answer, { id }) => show(id, answer.liked, answer.likes),
  });
}

export const useReport = (id: string) =>
  useMutation({ mutationFn: (reason: ReportReason) => reportMeme(id, reason) });

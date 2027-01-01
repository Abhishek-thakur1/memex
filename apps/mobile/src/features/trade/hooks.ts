import { useState } from 'react';
import {
  skipToken,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { buyCost, type MemeSummary, type TradeReceipt, type TradeSide } from '@memex/shared';
import { marketKeys } from '@/features/market/hooks';
import { portfolioKeys } from '@/features/portfolio/hooks';
import { ApiError } from '@/lib/apiClient';
import { fetchQuote, fetchTrades, placeTrade } from './api';

export const tradeKeys = {
  quotes: ['quote'] as const,
  quote: (memeId: string, side: TradeSide, shares: number, supply: number) =>
    ['quote', memeId, side, shares, supply] as const,
  receipt: (id: string) => ['trade', id] as const,
  history: ['trades'] as const,
};

/**
 * A random uuid (version 4). It only has to differ from your other trades and is not a secret, so
 * Math.random is enough and the app needs no crypto package.
 */
function newKey(): string {
  const hex = (n: number) =>
    Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  const variant = '89ab'.charAt(Math.floor(Math.random() * 4));
  return `${hex(8)}-${hex(4)}-4${hex(3)}-${variant}${hex(3)}-${hex(12)}`;
}

/** The server's word on a quote the app has already worked out from `supply`. */
export const useQuote = (memeId: string, side: TradeSide, shares: number, supply: number) =>
  useQuery({
    queryKey: tradeKeys.quote(memeId, side, shares, supply),
    queryFn: () => fetchQuote(memeId, side, shares),
    enabled: shares > 0,
    staleTime: 5_000,
  });

export const isPriceMoved = (error: unknown) =>
  error instanceof ApiError && error.code === 'PRICE_MOVED';

/** How far the total may move against you before the server asks you to look again: 1%. */
const slippage = (side: TradeSide, amount: number) =>
  side === 'buy'
    ? { side, maxAmount: Math.floor((amount * 101) / 100) }
    : { side, minAmount: Math.ceil((amount * 99) / 100) };

type Order = { memeId: string; side: TradeSide; shares: number; amount: number };

export function usePlaceTrade() {
  const client = useQueryClient();
  // One key for each thing you set out to do, kept until it works. If the answer gets lost, trying
  // again sends the same key, even at a newer price, so nothing can trade twice.
  const [attempt, setAttempt] = useState({ of: '', key: '' });

  const mutation = useMutation({
    mutationFn: placeTrade,
    onSuccess: (receipt: TradeReceipt) => {
      setAttempt({ of: '', key: '' });
      client.setQueryData(tradeKeys.receipt(receipt.trade.id), receipt);
    },
    onSettled: (_receipt, _error, { memeId }) => {
      client.removeQueries({ queryKey: tradeKeys.quotes, type: 'inactive' });
      const changed = [
        tradeKeys.quotes,
        tradeKeys.history,
        marketKeys.lists,
        marketKeys.detail(memeId),
        portfolioKeys.summary,
        ['leaderboard'],
        ['profile'],
      ];
      changed.forEach((queryKey) => void client.invalidateQueries({ queryKey }));
    },
  });

  const trade = (
    { memeId, side, shares, amount }: Order,
    onDone: (receipt: TradeReceipt) => void,
  ) => {
    if (mutation.isPending) return;
    const of = `${memeId} ${side} ${shares}`;
    const idempotencyKey = attempt.of === of ? attempt.key : newKey();
    setAttempt({ of, key: idempotencyKey });
    mutation.mutate(
      { memeId, shares, idempotencyKey, ...slippage(side, amount) },
      { onSuccess: onDone },
    );
  };
  return { ...mutation, trade };
}

/** What the one-tap "Buy 10" costs at the price on the screen. */
export const buyTenCost = (meme: Pick<MemeSummary, 'supply'>) => buyCost(meme.supply, 10);

export function useBuyTen() {
  const { trade, ...rest } = usePlaceTrade();
  return {
    ...rest,
    buy: (meme: Pick<MemeSummary, 'id' | 'supply'>, onDone: (receipt: TradeReceipt) => void) =>
      trade({ memeId: meme.id, side: 'buy', shares: 10, amount: buyTenCost(meme) }, onDone),
  };
}

/** The answer to a trade you just made. Undefined once the app has restarted: see History. */
export const useReceipt = (id: string) =>
  useQuery<TradeReceipt>({
    queryKey: tradeKeys.receipt(id),
    queryFn: skipToken,
    staleTime: Infinity,
  }).data;

export const useHistory = () =>
  useInfiniteQuery({
    queryKey: tradeKeys.history,
    queryFn: ({ pageParam }) => fetchTrades(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    select: (data) => data.pages.flatMap((p) => p.items),
  });

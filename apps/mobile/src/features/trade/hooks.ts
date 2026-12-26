import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Meme, QuoteRequest, TradeResult, TradeSide } from '@memex/shared';
import { marketKeys } from '@/features/market/hooks';
import { portfolioKeys } from '@/features/portfolio/hooks';
import { ApiError } from '@/lib/apiClient';
import { fetchHistory, fetchTrade, placeTrade, quote, setAlert } from './api';

export const tradeKeys = {
  quotes: ['quote'] as const,
  quote: (memeId: string, side: TradeSide, shares: number) =>
    ['quote', memeId, side, shares] as const,
  result: (id: string) => ['trade', id] as const,
  history: ['trades'] as const,
};

/** Unique enough to tell two attempts apart. It is not a secret. */
function newKey(): string {
  const part = () => Math.random().toString(36).slice(2, 12).padEnd(10, '0');
  return `${Date.now().toString(36)}-${part()}-${part()}`;
}

/** The last figures stay while new ones load; `isPlaceholderData` says they are old. */
export const useQuote = ({ memeId, side, shares }: QuoteRequest) =>
  useQuery({
    queryKey: tradeKeys.quote(memeId, side, shares),
    queryFn: () => quote({ memeId, side, shares }),
    enabled: shares > 0,
    placeholderData: keepPreviousData,
    staleTime: 5_000,
  });

export const isPriceMoved = (error: unknown) =>
  error instanceof ApiError && error.code === 'PRICE_MOVED';

export function usePlaceTrade() {
  const client = useQueryClient();
  // One key for each intent. A retry after a lost answer reuses it, so nothing trades twice.
  const [attempt, setAttempt] = useState({ of: '', key: '' });

  const mutation = useMutation({
    mutationFn: placeTrade,
    onSuccess: (result: TradeResult) => {
      setAttempt({ of: '', key: '' });
      client.setQueryData(tradeKeys.result(result.trade.id), result);
    },
    onSettled: (_result, _error, { memeId }) => {
      client.removeQueries({ queryKey: tradeKeys.quotes, type: 'inactive' });
      const changed = [
        tradeKeys.quotes,
        tradeKeys.history,
        marketKeys.lists,
        marketKeys.detail(memeId),
        portfolioKeys.summary,
        ['leaderboard'],
        ['profile'],
        ['activity'],
        ['feed'],
      ];
      changed.forEach((queryKey) => void client.invalidateQueries({ queryKey }));
    },
  });

  const trade = (
    request: QuoteRequest & { quotedTotal: number },
    onDone: (result: TradeResult) => void,
  ) => {
    if (mutation.isPending) return;
    const of = JSON.stringify(request);
    const key = attempt.of === of ? attempt.key : newKey();
    setAttempt({ of, key });
    mutation.mutate({ ...request, idempotencyKey: key }, { onSuccess: onDone });
  };
  return { ...mutation, trade };
}

/** The one-tap "Buy 10", at the cost the server put on the button. */
export function useBuyTen() {
  const { trade, ...rest } = usePlaceTrade();
  return {
    ...rest,
    buy: (meme: Pick<Meme, 'id' | 'buy10Cost'>, onDone: (result: TradeResult) => void) =>
      trade({ memeId: meme.id, side: 'buy', shares: 10, quotedTotal: meme.buy10Cost }, onDone),
  };
}

export const useTrade = (id: string) =>
  useQuery({
    queryKey: tradeKeys.result(id),
    queryFn: () => fetchTrade(id),
    staleTime: Infinity,
  });

export const useHistory = () => useQuery({ queryKey: tradeKeys.history, queryFn: fetchHistory });

export function useAlert(tradeId: string, memeId: string) {
  const client = useQueryClient();
  const key = tradeKeys.result(tradeId);
  const show = (alertOn: boolean) =>
    client.setQueryData<TradeResult>(key, (now) => now && { ...now, alertOn });
  return useMutation({
    mutationFn: (on: boolean) => setAlert(memeId, on),
    onMutate: show,
    onError: (_error, on) => show(!on),
  });
}

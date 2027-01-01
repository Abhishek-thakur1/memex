import {
  TradePage,
  TradeQuote,
  TradeReceipt,
  type TradeOrder,
  type TradeSide,
} from '@memex/shared';
import { api } from '@/lib/apiClient';

export const fetchQuote = async (memeId: string, side: TradeSide, shares: number) =>
  TradeQuote.parse(await api<unknown>(`/memes/${memeId}/quote?side=${side}&shares=${shares}`));

export const placeTrade = async (order: TradeOrder) =>
  TradeReceipt.parse(await api<unknown>('/trades', { method: 'POST', body: order }));

export const fetchTrades = async (cursor: string | null) =>
  TradePage.parse(
    await api<unknown>(
      `/me/trades${cursor === null ? '' : `?cursor=${encodeURIComponent(cursor)}`}`,
    ),
  );

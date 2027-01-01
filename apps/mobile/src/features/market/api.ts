import {
  LikeResponse,
  MemePage,
  MemeView,
  Ok,
  PriceHistory,
  type HistoryRange,
  type MemeSort,
  type ReportReason,
} from '@memex/shared';
import { api } from '@/lib/apiClient';
import { respond } from '@/mocks/respond';
import { world } from '@/mocks/world';

export async function fetchMemes(sort: MemeSort, cursor: string | null): Promise<MemePage> {
  const from = cursor === null ? '' : `&cursor=${encodeURIComponent(cursor)}`;
  const page = MemePage.parse(await api<unknown>(`/memes?sort=${sort}${from}`));
  // MOCK(brick-5) The server will leave out blocked creators itself.
  return { ...page, items: page.items.filter((m) => !world.blocked.has(m.creatorName)) };
}

export const fetchMeme = async (id: string) => MemeView.parse(await api<unknown>(`/memes/${id}`));

export const fetchPrices = async (id: string, range: HistoryRange) =>
  PriceHistory.parse(await api<unknown>(`/memes/${id}/history?range=${range}`));

export const setLike = async (id: string, liked: boolean) =>
  LikeResponse.parse(await api<unknown>(`/memes/${id}/like`, { method: liked ? 'PUT' : 'DELETE' }));

// MOCK(brick-5) POST /memes/:id/report
export const reportMeme = (_id: string, _reason: ReportReason) =>
  respond(Ok, () => ({ ok: true as const }));

import {
  LikeResponse,
  MemeDetail,
  MemeList,
  Ok,
  type MarketTab,
  type ReportReason,
} from '@memex/shared';
import { currentUser } from '@/features/auth/session';
import { ApiError } from '@/lib/apiClient';
import { priceAt, round1, round2 } from '@/mocks/curve';
import { respond } from '@/mocks/respond';
import { memeCard, visibleMemes, world } from '@/mocks/world';

const me = () => currentUser()?.username ?? 'you';

export function findMeme(id: string) {
  const meme = world.memes.find((m) => m.id === id);
  if (!meme) throw new ApiError(404, 'NOT_FOUND', 'This meme isn’t listed any more.');
  return meme;
}

// MOCK(brick-2) GET /memes?tab=
export const fetchMemes = (tab: MarketTab) =>
  respond(
    MemeList,
    () => {
      const list = visibleMemes().map((m) => memeCard(m, me()));
      if (tab === 'gainers') return list.sort((a, b) => b.change24h - a.change24h);
      if (tab === 'losers') return list.sort((a, b) => a.change24h - b.change24h);
      return list;
    },
    () => [],
  );

// MOCK(brick-2) GET /memes/:id
export const fetchMeme = (id: string) =>
  respond(MemeDetail, () => {
    const m = findMeme(id);
    const held = world.positions.get(id);
    const value = held ? round2(held.shares * priceAt(m.supply)) : 0;
    return {
      ...memeCard(m, me()),
      holders: m.holders,
      likes: m.likes,
      liked: m.liked,
      mine: m.creatorName === '',
      history: m.history,
      position: held
        ? {
            shares: held.shares,
            avgPrice: round2(held.cost / held.shares),
            value,
            profit: round2(value - held.cost),
            profitPct: round1((value / held.cost - 1) * 100),
          }
        : null,
    };
  });

// MOCK(brick-2) PUT or DELETE /memes/:id/like
export const setLike = (id: string, liked: boolean) =>
  respond(LikeResponse, () => {
    const m = findMeme(id);
    if (m.liked !== liked) m.likes += liked ? 1 : -1;
    m.liked = liked;
    return { liked, likes: m.likes };
  });

// MOCK(brick-5) POST /memes/:id/report
export const reportMeme = (id: string, _reason: ReportReason) =>
  respond(Ok, () => {
    findMeme(id);
    return { ok: true as const };
  });

import {
  Ok,
  Quote,
  TradeHistory,
  TradeResult,
  type QuoteRequest,
  type TradeRequest,
} from '@memex/shared';
import { ApiError } from '@/lib/apiClient';
import { costOf, maxBuy, priceAt, round1, round2, saleOf } from '@/mocks/curve';
import { respond } from '@/mocks/respond';
import { changeOf, world } from '@/mocks/world';

function find(memeId: string) {
  const meme = world.memes.find((m) => m.id === memeId);
  if (!meme) throw new ApiError(404, 'NOT_FOUND', 'This meme isn’t listed any more.');
  return meme;
}

function work({ memeId, side, shares }: QuoteRequest): Quote {
  const { supply } = find(memeId);
  const owned = world.positions.get(memeId)?.shares ?? 0;
  const price = priceAt(supply);
  const maxShares = side === 'buy' ? maxBuy(supply, world.balance) : owned;
  const base = { memeId, side, shares, price, maxShares, possible: shares <= maxShares };
  // More than you own can't be priced: the curve doesn't go below zero shares.
  if (side === 'sell' && shares > owned) {
    return { ...base, avgPrice: 0, impactPct: 0, total: 0, balanceAfter: world.balance };
  }
  const total = side === 'buy' ? costOf(supply, shares) : saleOf(supply, shares);
  const after = priceAt(side === 'buy' ? supply + shares : supply - shares);
  return {
    ...base,
    total,
    avgPrice: round2(total / shares),
    impactPct: round1((after / price - 1) * 100),
    balanceAfter: round2(world.balance + (side === 'buy' ? -total : total)),
  };
}

// MOCK(brick-3) GET /memes/:id/quote
export const quote = (request: QuoteRequest) => respond(Quote, () => work(request));

// MOCK(brick-3) POST /trades
export const placeTrade = (request: TradeRequest) =>
  respond(TradeResult, () => {
    const done = world.tradeKeys.get(request.idempotencyKey);
    if (done !== undefined) return findTrade(done);

    const q = work(request);
    if (!q.possible) {
      throw request.side === 'buy'
        ? new ApiError(422, 'NOT_ENOUGH_COINS', 'You don’t have enough coins for that.')
        : new ApiError(422, 'NOT_ENOUGH_SHARES', 'You don’t own that many shares.');
    }
    if (Math.abs(q.total / request.quotedTotal - 1) > 0.02) {
      throw new ApiError(409, 'PRICE_MOVED', 'The price moved. Here is a fresh quote.');
    }

    const { memeId, side, shares } = request;
    const m = find(memeId);
    const held = world.positions.get(memeId);
    if (side === 'buy') {
      if (!held) m.holders += 1;
      world.positions.set(memeId, {
        shares: (held?.shares ?? 0) + shares,
        cost: round2((held?.cost ?? 0) + q.total),
      });
      m.supply += shares;
    } else if (held) {
      const left = held.shares - shares;
      if (left === 0) {
        world.positions.delete(memeId);
        m.holders -= 1;
      } else {
        world.positions.set(memeId, {
          shares: left,
          cost: round2((held.cost * left) / held.shares),
        });
      }
      m.supply -= shares;
    }
    world.balance = q.balanceAfter;
    const now = priceAt(m.supply);
    m.history = {
      '1D': [...m.history['1D'], now],
      '1W': [...m.history['1W'], now],
      ALL: [...m.history.ALL, now],
    };

    const rankBefore = world.rankToday;
    if (side === 'buy') world.rankToday = Math.max(31, rankBefore - 3);
    // A first trade is one quest of three. The demo trader had the other two done.
    world.questsDone = world.demo ? 3 : Math.max(1, world.questsDone);
    const result: TradeResult = {
      trade: {
        id: `t${Date.now()}`,
        memeId,
        caption: m.caption,
        imageUrl: m.imageUrl,
        side,
        shares,
        avgPrice: q.avgPrice,
        total: q.total,
        at: new Date().toISOString(),
      },
      change24h: changeOf(m),
      holderNumber: side === 'buy' ? m.holders : null,
      rankBefore,
      rankAfter: world.rankToday,
      questsDone: world.questsDone,
      questsTotal: 3,
      questReward: 300,
      alertOn: m.alertOn,
    };
    world.trades.unshift(result);
    world.tradeKeys.set(request.idempotencyKey, result.trade.id);
    return result;
  });

function findTrade(id: string) {
  const result = world.trades.find((t) => t.trade.id === id);
  if (!result) throw new ApiError(404, 'NOT_FOUND', 'That trade wasn’t found.');
  return result;
}

// MOCK(brick-3) GET /trades/:id
export const fetchTrade = (id: string) => respond(TradeResult, () => findTrade(id));

// MOCK(brick-3) GET /trades
export const fetchHistory = () =>
  respond(
    TradeHistory,
    () => world.trades.map((t) => t.trade),
    () => [],
  );

// MOCK(brick-6) PUT /memes/:id/alert
export const setAlert = (memeId: string, on: boolean) =>
  respond(Ok, () => {
    find(memeId).alertOn = on;
    world.trades.forEach((t) => {
      if (t.trade.memeId === memeId) t.alertOn = on;
    });
    return { ok: true as const };
  });

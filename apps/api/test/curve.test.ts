import { describe, expect, it } from 'vitest';
import {
  buyCost,
  costAfterSale,
  MAX_SHARES,
  maxBuy,
  priceAt,
  sellValue,
  STARTING_COINS,
} from '@memex/shared';

/** The formulas exactly as written in the rules, as a fraction of a coin over 2000. */
const ruleCost = (s: bigint, n: bigint) => 10n * (2000n * n + 2n * s * n + n * n);

describe('the bonding curve', () => {
  it('gives exact prices', () => {
    expect([0, 1, 50, 1000].map(priceAt)).toEqual([10_000, 10_010, 10_500, 20_000]);
  });

  it('gives exact costs', () => {
    expect(buyCost(0, 1)).toBe(10_005);
    expect(buyCost(0, 50)).toBe(512_500);
    expect(buyCost(0, 1000)).toBe(15_000_000);
    expect(buyCost(1000, 10)).toBe(200_500);
    expect(buyCost(123, 0)).toBe(0);
  });

  it('matches the rule with nothing lost to rounding', () => {
    for (const s of [0, 1, 7, 999, 12_345, 10_000_000]) {
      for (const n of [1, 2, 3, 99, 1000]) {
        const cost = buyCost(s, n);
        expect(Number.isSafeInteger(cost)).toBe(true);
        expect(BigInt(cost) * 2n).toBe(ruleCost(BigInt(s), BigInt(n)));
      }
    }
  });

  it('pays back exactly what was paid, however the shares are split up', () => {
    for (const s of [0, 1, 333, 54_321]) {
      for (const n of [1, 7, 50, 1000]) expect(sellValue(s + n, n)).toBe(buyCost(s, n));
    }
    const inParts = buyCost(20, 3) + buyCost(23, 40) + buyCost(63, 7);
    expect(inParts).toBe(buyCost(20, 50));
    expect(sellValue(70, 11) + sellValue(59, 39)).toBe(inParts);
  });

  it('finds the most you can buy', () => {
    for (const [s, coins] of [
      [0, STARTING_COINS],
      [500, 1_234_567],
      [0, 10_005],
    ] as const) {
      const n = maxBuy(s, coins);
      expect(buyCost(s, n)).toBeLessThanOrEqual(coins);
      expect(buyCost(s, n + 1)).toBeGreaterThan(coins);
    }
    expect(maxBuy(0, 10_004)).toBe(0);
    expect(maxBuy(0, 1e12)).toBe(MAX_SHARES);
  });
});

describe('average cost after a sale', () => {
  it('takes away the sold part and rounds what is left down', () => {
    expect(costAfterSale(512_500, 50, 20)).toBe(307_500);
    expect(costAfterSale(100, 3, 1)).toBe(66);
    expect(costAfterSale(512_500, 50, 50)).toBe(0);
  });

  it('stays exact where a plain number would not', () => {
    const cost = 9_007_199_254_740_991;
    expect(costAfterSale(cost, 3, 1)).toBe(Number((BigInt(cost) * 2n) / 3n));
  });
});

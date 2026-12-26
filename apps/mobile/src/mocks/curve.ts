/**
 * MOCK(brick-3) The bonding curve from CLAUDE.md:
 *   price(s) = 10 × (1 + s/1000), cost(s, n) = 10 × (n + (2sn + n²)/2000)
 * The real sums run in Postgres NUMERIC. Here they are whole hundredths of a coin, so the mock
 * has no float drift either. Only the mock server may use this file.
 */
export const priceAt = (supply: number) => (1000 + supply) / 100;

/** Cost of the next n shares when `supply` are already out. */
export const costOf = (supply: number, n: number) =>
  Math.round(1000 * n + (2 * supply * n + n * n) / 2) / 100;

/** What selling n shares pays: the cost of buying the same ones back. */
export const saleOf = (supply: number, n: number) => costOf(supply - n, n);

/** The supply at which one share costs `price`. */
export const supplyAt = (price: number) => Math.round(price * 100) - 1000;

/** The most shares `balance` buys. */
export function maxBuy(supply: number, balance: number): number {
  let low = 0;
  let high = Math.floor(balance / priceAt(supply));
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (costOf(supply, middle) <= balance) low = middle;
    else high = middle - 1;
  }
  return low;
}

/** Keeps sums of coins on whole hundredths. */
export const round2 = (v: number) => Math.round(v * 100) / 100;
export const round1 = (v: number) => Math.round(v * 10) / 10;

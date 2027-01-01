/**
 * The bonding curve, shared so the app's quotes match the server to the last unit.
 *
 * Amounts are whole units of 1/1000 coin. In those units both formulas are exact, so nothing is
 * ever rounded and no coin appears or disappears:
 *   price(s)   = 10 × (1 + s/1000) coins             = 10000 + 10s units
 *   cost(s, n) = 10 × (n + (2sn + n²)/2000) coins    = 10000n + 10sn + 5n² units
 * (Hundredths would not do: one share at supply 0 costs 10.005 coins.)
 *
 * Plain numbers hold whole values exactly up to 9 × 10¹⁵ units, which is 9 trillion coins.
 * The database has the same formula as sell_value(), and a test compares the two.
 */
export const UNITS = 1000;

/** What every new trader gets, in units. */
export const STARTING_COINS = 10_000 * UNITS;

/** The most shares in one trade. */
export const MAX_SHARES = 1000;

/** Price of the next share when `supply` shares are out. */
export const priceAt = (supply: number): number => 10_000 + 10 * supply;

/** What the next `shares` cost when `supply` are already out. */
export const buyCost = (supply: number, shares: number): number =>
  10_000 * shares + 10 * supply * shares + 5 * shares * shares;

/** What selling `shares` pays: exactly what buying them back would cost. */
export const sellValue = (supply: number, shares: number): number =>
  buyCost(supply - shares, shares);

/** The most shares `coins` can buy in one trade. */
export function maxBuy(supply: number, coins: number): number {
  let low = 0;
  let high = MAX_SHARES;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (buyCost(supply, middle) <= coins) low = middle;
    else high = middle - 1;
  }
  return low;
}

/**
 * What the shares you keep cost you, at average cost: selling k of n shares takes k/n of it away.
 * Rounded down to a whole unit. BigInt, because the product can pass what a number holds exactly.
 */
export const costAfterSale = (cost: number, shares: number, sold: number): number =>
  Number((BigInt(cost) * BigInt(shares - sold)) / BigInt(shares));

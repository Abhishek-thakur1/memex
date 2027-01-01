/**
 * Shows an amount, which is in units of 1/1000 coin, as coins with two decimals and Indian
 * grouping: 102480500 is 1,02,480.50.
 * Hand-written instead of Intl because animated numbers call it on the UI thread, where Intl
 * isn't available. Display only: the sums are done in whole units, see curve.ts in packages/shared.
 */
export function coins(amount: number): string {
  'worklet';
  const cents = Math.round(Math.abs(amount) / 10);
  const whole = String(Math.floor(cents / 100));
  const tail = whole.slice(-3);
  const head = whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  const sign = amount < 0 && cents > 0 ? '−' : '';
  return `${sign}${head ? `${head},` : ''}${tail}.${String(cents % 100).padStart(2, '0')}`;
}

/** Whole coins, for counting up: 10,000. */
export function wholeCoins(amount: number): string {
  'worklet';
  return coins(Math.round(amount / 1000) * 1000).slice(0, -3);
}

/** "+612.40" or "−81.00" */
export const signed = (v: number) => `${v < 0 ? '−' : '+'}${coins(Math.abs(v))}`;

/** "+4.1%", for ranks, where no price is moving. */
export const plainPct = (v: number) => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(1)}%`;

/** "1 share", "50 shares" */
export const shareCount = (n: number) => `${n} ${n === 1 ? 'share' : 'shares'}`;

/** "▲ +12.4%" or "▼ −6.3%": the arrow carries the meaning for colour-blind users. */
export function pct(v: number): string {
  'worklet';
  return `${v >= 0 ? '▲ +' : '▼ −'}${Math.abs(v).toFixed(1)}%`;
}

/** "▲ +580.75 (3.6%)" */
export const delta = (v: number, percent: number) =>
  `${v >= 0 ? '▲ +' : '▼ −'}${coins(Math.abs(v))} (${Math.abs(percent).toFixed(1)}%)`;

/**
 * Two decimals with Indian grouping: 1,02,480.50.
 * Hand-written instead of Intl because animated numbers call it on the UI thread, where Intl
 * isn't available. Display only: coin maths stays on the server.
 */
export function coins(v: number): string {
  'worklet';
  const [whole = '0', cents = '00'] = Math.abs(v).toFixed(2).split('.');
  const tail = whole.slice(-3);
  const head = whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  const negative = v < 0 && Number(whole + cents) > 0;
  return `${negative ? '−' : ''}${head ? `${head},` : ''}${tail}.${cents}`;
}

/** "▲ +12.4%" or "▼ −6.3%": the arrow carries the meaning for colour-blind users. */
export function pct(v: number): string {
  'worklet';
  return `${v >= 0 ? '▲ +' : '▼ −'}${Math.abs(v).toFixed(1)}%`;
}

/** "▲ +580.75 (3.6%)" */
export const delta = (v: number, percent: number) =>
  `${v >= 0 ? '▲ +' : '▼ −'}${coins(Math.abs(v))} (${Math.abs(percent).toFixed(1)}%)`;

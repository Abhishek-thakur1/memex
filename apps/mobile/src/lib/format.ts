const coinFmt = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const coins = (v: number) => coinFmt.format(v);

/** "▲ +12.4%" / "▼ -6.3%" — the arrow carries meaning for colour-blind users. */
export const pct = (v: number) => (v >= 0 ? `▲ +${v.toFixed(1)}%` : `▼ ${v.toFixed(1)}%`);

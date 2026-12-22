/** Every line is drawn with this many points, so any shape can morph into any other. */
export const SAMPLES = 128;

/** Value at position p (0..1) along a list of evenly spaced values. */
export function valueAt(values: readonly number[], p: number): number {
  'worklet';
  const last = values.length - 1;
  const x = Math.min(Math.max(p, 0), 1) * last;
  const i = Math.floor(x);
  const a = values[i] ?? 0;
  const b = values[Math.min(i + 1, last)] ?? a;
  return a + (b - a) * (x - i);
}

/** Scales a series to 0..1 (lowest to highest) and resamples it to SAMPLES points. */
export function toShape(values: readonly number[]): number[] {
  const min = Math.min(...values);
  const span = Math.max(...values) - min;
  return Array.from({ length: SAMPLES }, (_, i) =>
    // An empty or flat series is a level line through the middle.
    span > 0 ? (valueAt(values, i / (SAMPLES - 1)) - min) / span : 0.5,
  );
}

/** The shape part-way (t: 0..1) from a to b. */
export function mix(a: readonly number[], b: readonly number[], t: number): number[] {
  'worklet';
  return b.map((to, i) => {
    const from = a[i] ?? to;
    return from + (to - from) * t;
  });
}

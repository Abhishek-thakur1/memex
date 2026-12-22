/**
 * The five line shapes of the onboarding, in the 390 × 844 design frame, and the maths to morph
 * between them. No React and no imports, so it can be tested on its own.
 *
 * A line is a flat list [x0, y0, x1, y1, …] of POINTS points, evenly spaced along its length.
 * Since every scene has the same number of points, any shape can morph into any other.
 */
export const POINTS = 120;
export const LAST_SCENE = 4;

const FRAME_WIDTH = 390;
const TEXT_TOP = 548;
/** Text, buttons and margin below TEXT_TOP. They don't shrink on short phones; the picture does. */
const BELOW_PICTURE = 296;
const RING = { x: 195, y: 270, r: 110, gap: 0.275 };

type Point = readonly [x: number, y: number];

/** Where the coin lands on the stairs. The first is where it starts. */
export const LANDINGS: readonly Point[] = [
  [40, 470],
  [115, 410],
  [205, 340],
  [295, 270],
  [370, 200],
];
const STAIRS: readonly Point[] = [
  [-20, 470],
  [70, 470],
  [70, 410],
  [160, 410],
  [160, 340],
  [250, 340],
  [250, 270],
  [340, 270],
  [340, 200],
  [410, 200],
];

function curve(f: (t: number) => Point): Point[] {
  return Array.from({ length: 1001 }, (_, i) => f(i / 1000));
}
const across = (t: number) => -20 + 430 * t;

const SCENES: readonly (readonly Point[])[] = [
  curve((t) => {
    const angle = -Math.PI / 2 + RING.gap + t * (2 * Math.PI - 2 * RING.gap);
    return [RING.x + RING.r * Math.cos(angle), RING.y + RING.r * Math.sin(angle)];
  }),
  curve((t) => [across(t), 330 + 4 * Math.sin(13 * t)]),
  curve((t) => [across(t), 430 - 280 * t ** 3.2 + 7 * Math.sin(22 * t) * (1 - t)]),
  STAIRS,
  curve((t) => [across(t), 352 + 24 * Math.sin(2 * Math.PI * 1.2 * t + 0.6)]),
];

const distance = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** POINTS points evenly spaced along the path. */
export function resample(path: readonly Point[]): Point[] {
  const lengths = [0];
  path.forEach((p, i) => {
    const before = path[i - 1];
    if (before) lengths.push((lengths[i - 1] ?? 0) + distance(before, p));
  });
  const total = lengths.at(-1) ?? 0;

  let segment = 1;
  const points = Array.from({ length: POINTS }, (_, k): Point => {
    const target = (k / (POINTS - 1)) * total;
    while (segment < path.length - 1 && (lengths[segment] ?? 0) < target) segment++;
    const a = path[segment - 1] ?? [0, 0];
    const b = path[segment] ?? a;
    const start = lengths[segment - 1] ?? 0;
    const span = (lengths[segment] ?? 0) - start;
    const t = span > 0 ? (target - start) / span : 0;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  });

  // Few-point paths have real corners. Move the nearest point onto each, or they'd be cut off.
  if (path.length < POINTS && total > 0) {
    path.forEach((corner, i) => {
      points[Math.round(((lengths[i] ?? 0) / total) * (POINTS - 1))] = corner;
    });
  }
  return points;
}

/** How the design frame maps onto this screen. */
export type Frame = {
  /** Horizontal scale: always fills the width. */
  x: number;
  /** Vertical scale of the picture: smaller than `x` on short phones. */
  y: number;
  /** Where the scene's text starts. */
  textTop: number;
};

export function fitFrame(width: number, height: number, bottomInset: number): Frame {
  const x = width / FRAME_WIDTH;
  const textTop = Math.min(TEXT_TOP * x, height - BELOW_PICTURE - bottomInset);
  return { x, y: textTop / TEXT_TOP, textTop };
}

/** All five lines in screen coordinates. The ring stays round however short the phone is. */
export function linesFor(frame: Frame): number[][] {
  return SCENES.map((scene, i) =>
    resample(scene).flatMap(([x, y]) => [
      i === 0 ? RING.x * frame.x + (x - RING.x) * frame.y : x * frame.x,
      y * frame.y,
    ]),
  );
}

/** The line at `progress`: point by point between the scenes on either side of it. */
export function lineAt(lines: readonly number[][], progress: number): number[] {
  'worklet';
  const p = Math.min(Math.max(progress, 0), LAST_SCENE);
  const i = Math.min(Math.floor(p), LAST_SCENE - 1);
  const t = p - i;
  const from = lines[i] ?? [];
  const to = lines[i + 1] ?? from;
  return from.map((a, k) => a + ((to[k] ?? a) - a) * t);
}

/** The point a fraction u (0..1) of the way along a line. */
export function pointAt(line: readonly number[], u: number): { x: number; y: number } {
  'worklet';
  const at = Math.min(Math.max(u, 0), 1) * (POINTS - 1);
  const i = Math.min(Math.floor(at), POINTS - 2);
  const t = at - i;
  const x = line[2 * i] ?? 0;
  const y = line[2 * i + 1] ?? 0;
  return {
    x: x + ((line[2 * i + 2] ?? x) - x) * t,
    y: y + ((line[2 * i + 3] ?? y) - y) * t,
  };
}

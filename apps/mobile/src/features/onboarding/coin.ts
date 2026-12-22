import { LANDINGS, LAST_SCENE, pointAt, type Frame } from './geometry';

/** How far each scene's own animation has run, 0 to 1. Scenes 2 and 5 don't have one. */
export type Plays = { ring: number; climb: number; hops: number };

export const HOPS_MS = 2600;
/** Four hops leave time at the end for the "#1 today" pill to pop in. */
const HOP_MS = 580;
const TAKEOFF = 0.14; // share of a hop spent crouching
const TOUCHDOWN = 0.8; // share of a hop at which the coin lands
const LIFT = 46;
const SQUASH = 0.28;
const ABOVE_LINE = 11;
const STAIRS_SCENE = 3;

/** Fractions of the staircase's length at which the landings sit (700 units in all). */
const LANDING_U = [60 / 700, 195 / 700, 355 / 700, 515 / 700, 660 / 700];

function lerp(a: number, b: number, t: number) {
  'worklet';
  return a + (b - a) * t;
}
function clamp01(v: number) {
  'worklet';
  return Math.min(Math.max(v, 0), 1);
}

/** When the coin touches down on landing i, and when it takes off again, in 0..1 of the hops. */
export function landingTime(i: number) {
  'worklet';
  return ((i - 1 + TOUCHDOWN) * HOP_MS) / HOPS_MS;
}
export function takeoffTime(i: number) {
  'worklet';
  return ((i + TAKEOFF) * HOP_MS) / HOPS_MS;
}

/** Where the hopping coin is. `squash` is 0 when round and 1 when flattest. */
export function hopAt(hops: number) {
  'worklet';
  const last = LANDINGS.length - 1;
  const time = (clamp01(hops) * HOPS_MS) / HOP_MS;
  const hop = Math.min(Math.floor(time), last - 1);
  const within = Math.min(time - hop, 1);
  const flight = clamp01((within - TAKEOFF) / (TOUCHDOWN - TAKEOFF));

  let squash = Math.max(0, 1 - flight * 5); // springs back to round just after takeoff
  if (within < TAKEOFF) squash = Math.sin((Math.PI / 2) * (within / TAKEOFF));
  if (within > TOUCHDOWN) squash = Math.sin(Math.PI * ((within - TOUCHDOWN) / (1 - TOUCHDOWN)));

  const [x0, y0] = LANDINGS[hop] ?? [0, 0];
  const [x1, y1] = LANDINGS[hop + 1] ?? [x0, y0];
  return {
    x: lerp(x0, x1, flight),
    y: lerp(y0, y1, flight) - LIFT * Math.sin(Math.PI * flight),
    u: lerp(LANDING_U[hop] ?? 0, LANDING_U[hop + 1] ?? 1, flight),
    squash: Math.abs(squash) < 1e-6 ? 0 : squash * SQUASH,
  };
}

/** The coin's place along the line while `scene` is showing. */
function alongLine(scene: number, plays: Plays) {
  'worklet';
  if (scene === 0) return lerp(0.02, 0.98, plays.ring);
  if (scene === 1) return 0.5;
  if (scene === 2) return lerp(0.06, 0.86, plays.climb);
  if (scene === STAIRS_SCENE) return hopAt(plays.hops).u;
  return 0.3;
}

/**
 * The centre of the coin on the line being drawn right now. Between scenes it slides from where
 * one scene left it to where the next one starts, so it never leaves the line or jumps, whichever
 * way you swipe and whatever was playing.
 */
export function coinAt(
  line: readonly number[],
  stairs: readonly number[],
  progress: number,
  plays: Plays,
  frame: Frame,
) {
  'worklet';
  const p = Math.min(Math.max(progress, 0), LAST_SCENE);
  const scene = Math.min(Math.floor(p), LAST_SCENE - 1);
  const t = p - scene;
  const at = pointAt(line, lerp(alongLine(scene, plays), alongLine(scene + 1, plays), t));

  // On the stairs the coin leaves the line to hop. Fade that part out as the scene moves away.
  const onStairs = clamp01(1 - Math.abs(p - STAIRS_SCENE));
  const hop = hopAt(plays.hops);
  const step = pointAt(stairs, hop.u);
  return {
    x: at.x + (hop.x * frame.x - step.x) * onStairs,
    // On the ring it sits on the line; everywhere else, just above.
    y: at.y + (hop.y * frame.y - step.y) * onStairs - ABOVE_LINE * clamp01(p),
    squash: hop.squash * onStairs,
  };
}

import { Easing } from 'react-native-reanimated';

export const durations = {
  fast: 160, // press, toggles, chips
  base: 280, // tabs, sheets, list entrance
  hero: 1000, // line draw, morphs, success
  reduced: 150, // the fade that replaces morphs and staggers under reduce motion
  stagger: 50, // gap between items in a staggered entrance
  shimmer: 1200, // one skeleton sweep
} as const;

export const easings = {
  standard: Easing.bezier(0.2, 0, 0, 1),
  morph: Easing.bezier(0.65, 0, 0.35, 1),
} as const;

export const springs = {
  sheet: { damping: 18, stiffness: 180, mass: 1 },
} as const;

export const pressScale = 0.97;

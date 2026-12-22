import type { TextStyle } from 'react-native';

/**
 * Loaded in src/theme/fonts.ts. On Android each weight is its own family, so pick the family
 * and never set fontWeight.
 */
export const fonts = {
  displayHeavy: 'BricolageGrotesque_800ExtraBold',
  display: 'BricolageGrotesque_700Bold',
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

/** Digits share one width, so prices don't jitter as they tick. Goes on every number. */
export const tabular = { fontVariant: ['tabular-nums'] } satisfies TextStyle;

export const type = {
  // The hero is always a number, so it is Inter (as in the design), not Bricolage.
  hero: { fontFamily: fonts.bold, fontSize: 40, lineHeight: 48, ...tabular },
  // Onboarding only: its scene titles and the counter in the ring.
  headline: { fontFamily: fonts.displayHeavy, fontSize: 34, lineHeight: 38 },
  counter: { fontFamily: fonts.bold, fontSize: 44, lineHeight: 52, ...tabular },
  display: { fontFamily: fonts.displayHeavy, fontSize: 28, lineHeight: 34 },
  title: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28 },
  heading: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16 },
} as const satisfies Record<string, TextStyle>;

export type TypeToken = keyof typeof type;

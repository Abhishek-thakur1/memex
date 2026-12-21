import type { TextStyle } from 'react-native';

// Tokens match the MemeX design prototype (see CLAUDE.md). Screens use only these.
export const colors = {
  bg: '#0B0B0F', // dark ink
  surface: '#15151B',
  surfaceSunken: '#101014',
  border: '#22222A',
  borderStrong: '#2C2C36',
  text: '#F2F2EE',
  textMuted: '#B8B9C3',
  textFaint: '#9496A2',
  accent: '#9B87FF',
  onAccent: '#0B0B0F',
  up: '#34D399', // gain
  down: '#F87171', // loss
  warn: '#FFB547',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 } as const;

// Font families are loaded in app/_layout.tsx. On Android each weight is its own family,
// so pick the family, not fontWeight. Until they load, Android draws the system font.
export const font = {
  display: 'BricolageGrotesque_700Bold',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemibold: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
} as const;

/** Prices, balances and percentages: Inter with tabular numbers so digits line up. */
export const numeric: TextStyle = { fontFamily: font.bodySemibold, fontVariant: ['tabular-nums'] };

export const touch = { min: 44 } as const;

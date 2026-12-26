/** Colour tokens. Gain is only for up and Buy, loss only for down (and Delete account). */
export const colors = {
  ink: '#0B0B0F', // app background
  surface: '#15151B', // cards, sheets
  raised: '#1C1C24', // pressed, skeleton
  line: '#26262F', // borders, dividers
  text: '#F4F4F6',
  text2: '#A1A1AA', // secondary
  text3: '#8A8A94', // hints
  accent: '#9B87FF', // brand, streaks, rewards
  onAccent: '#0B0B0F',
  gain: '#34D399',
  onGain: '#04130C',
  loss: '#F87171',
  warn: '#FFB547', // degraded status on the dev screen
  accentTint: 'rgba(155,135,255,0.14)',
  accentLine: 'rgba(155,135,255,0.35)', // border of tinted cards
  gainTint: 'rgba(52,211,153,0.16)',
  lossTint: 'rgba(248,113,113,0.16)',
  track: '#3A3A44', // a toggle that is off, the unfilled part of a bar
  scrim: 'rgba(5,5,8,0.72)', // behind a sheet
  gold: '#F7C552', // podium
  silver: '#C0C1C7',
  bronze: '#CD8B5A',
  transparent: 'transparent',
} as const;

/** The colours a trader can pick for their avatar. Ink text sits on all of them. */
export const avatarColors = {
  violet: '#9B87FF',
  green: '#34D399',
  blue: '#5CC7FE',
  orange: '#FFB48D',
  pink: '#FF91B2',
  yellow: '#F7C552',
} as const;

/** Stand-in tiles for memes that have no image yet. */
export const memeTiles = [
  '#5B3FD9',
  '#D9573F',
  '#3F6FD9',
  '#8E2F6E',
  '#1F8F72',
  '#B7862B',
] as const;

/** Onboarding background, one per scene: violet-ink, ink, green-ink, deep violet, ink. */
export const sceneInks = ['#120F21', '#0B0B0F', '#091610', '#15122A', '#0B0B0F'] as const;

export type ColorToken = keyof typeof colors;

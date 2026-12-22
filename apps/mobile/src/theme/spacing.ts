/** 4 pt grid. The key is the value in points. */
export const space = { 4: 4, 8: 8, 12: 12, 16: 16, 20: 20, 24: 24, 32: 32, 40: 40 } as const;

/** Fixed component sizes. */
export const sizes = {
  hairline: 1,
  stroke: 2,
  signatureLine: 3,
  coin: 9, // radius
  dot: 8,
  icon: 20,
  touch: 44, // smallest tappable area
  button: 52,
  chip: 36, // plus hit slop to reach `touch`
  tile: 28,
  tag: 28, // small chips and pills
  swatch: 14,
  friend: 30,
  thumb: 40,
  avatar: 40,
  holdingCard: 138,
  tabBar: 72,
  chart: 150,
  memeImage: 250,
} as const;

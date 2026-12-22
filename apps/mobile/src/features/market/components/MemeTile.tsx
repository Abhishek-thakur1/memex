import { View } from 'react-native';
import { memeTiles, radii, sizes } from '@/src/theme';

/** Coloured stand-in until memes have images. The same meme always gets the same colour. */
export function MemeTile({ id, size = sizes.thumb }: { id: string; size?: number }) {
  const hash = [...id].reduce((sum, c) => sum + c.charCodeAt(0), 0);
  const backgroundColor = memeTiles[hash % memeTiles.length];
  return <View style={{ width: size, height: size, borderRadius: radii.chip, backgroundColor }} />;
}

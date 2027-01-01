import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { imageUri } from '@/lib/apiClient';
import { durations, memeTiles, radii, sizes } from '@/theme';

type Props = { id: string; imageUrl: string | null; size?: number };

/** A meme's square thumbnail. The colour shows while the image loads, or if it can't. */
export function MemeTile({ id, imageUrl, size = sizes.thumb }: Props) {
  const hash = [...id].reduce((sum, c) => sum + c.charCodeAt(0), 0);
  const backgroundColor = memeTiles[hash % memeTiles.length];
  return (
    <View style={[styles.tile, { width: size, height: size, backgroundColor }]}>
      {imageUrl !== null && (
        <Image
          source={{ uri: imageUri(imageUrl) }}
          recyclingKey={id}
          contentFit="cover"
          transition={durations.fast}
          style={StyleSheet.absoluteFill}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({ tile: { overflow: 'hidden', borderRadius: radii.chip } });

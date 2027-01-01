import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { imageUri } from '@/lib/apiClient';
import { durations, memeTiles, radii } from '@/theme';

type Props = {
  id: string;
  imageUrl: string | null;
  caption: string;
  height: number;
  round?: boolean;
};

/** The whole meme, never cropped, over a blurred copy of itself that fills the sides. */
export function MemeImage({ id, imageUrl, caption, height, round = true }: Props) {
  const hash = [...id].reduce((sum, c) => sum + c.charCodeAt(0), 0);
  const source = imageUrl === null ? null : { uri: imageUri(imageUrl) };
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Meme: ${caption}`}
      style={[
        styles.box,
        { height, backgroundColor: memeTiles[hash % memeTiles.length] },
        round && styles.round,
      ]}
    >
      {source && (
        <>
          <Image
            source={source}
            contentFit="cover"
            blurRadius={40}
            style={StyleSheet.absoluteFill}
          />
          <Image
            source={source}
            contentFit="contain"
            transition={durations.fast}
            style={StyleSheet.absoluteFill}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden' },
  round: { borderRadius: radii.card },
});

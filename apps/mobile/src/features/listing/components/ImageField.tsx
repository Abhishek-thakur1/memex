import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { colors, radii, sizes, space } from '@/theme';
import { Body, Button, Caption, Skeleton } from '@/ui';

type Props = {
  uri: string | null;
  busy: boolean;
  onPick: (from: 'gallery' | 'camera') => void;
};

export function ImageField({ uri, busy, onPick }: Props) {
  return (
    <View style={styles.field}>
      {busy ? (
        <Skeleton height={BOX} radius={radii.card} />
      ) : uri ? (
        <Image
          source={{ uri }}
          contentFit="contain"
          accessibilityLabel="Your meme"
          style={styles.image}
        />
      ) : (
        <View style={styles.empty}>
          <Body>Choose an image</Body>
          <Caption>Gallery or camera · cropped to a square</Caption>
        </View>
      )}
      <View style={styles.buttons}>
        <Button
          label={uri ? 'Change' : 'Gallery'}
          variant="secondary"
          compact
          busy={busy}
          style={styles.grow}
          onPress={() => onPick('gallery')}
        />
        <Button
          label="Camera"
          variant="secondary"
          compact
          busy={busy}
          style={styles.grow}
          onPress={() => onPick('camera')}
        />
      </View>
    </View>
  );
}

const BOX = sizes.memeImage;

const styles = StyleSheet.create({
  field: { gap: space[12] },
  image: { height: BOX, borderRadius: radii.card, backgroundColor: colors.surface },
  empty: {
    height: BOX,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[8],
    borderRadius: radii.card,
    borderWidth: sizes.hairline,
    borderStyle: 'dashed',
    borderColor: colors.track,
    backgroundColor: colors.surface,
  },
  buttons: { flexDirection: 'row', gap: space[12] },
  grow: { flex: 1 },
});

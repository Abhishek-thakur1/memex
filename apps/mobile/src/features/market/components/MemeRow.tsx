import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { colors, radii, sizes, space, tabular, type } from '@/src/theme';
import { coins, pct } from '@/src/lib/format';
import type { Meme } from '../types';

function MemeRowBase({ meme }: { meme: Meme }) {
  const up = meme.change24h >= 0;
  return (
    <Link href={{ pathname: '/meme/[id]', params: { id: meme.id } }} asChild>
      <Pressable
        style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]}
        accessibilityRole="button"
        accessibilityLabel={`${meme.caption}, ${coins(meme.price)} coins, ${pct(meme.change24h)}`}
      >
        <View style={styles.thumb} />
        <View style={styles.middle}>
          <Text style={styles.caption} numberOfLines={2}>
            {meme.caption}
          </Text>
          <Text style={styles.creator}>@{meme.creatorName}</Text>
        </View>
        <View style={styles.right}>
          {/* TODO: sparkline (Skia) from meme.spark */}
          <Text style={styles.price}>{coins(meme.price)}</Text>
          <Text style={[styles.change, { color: up ? colors.gain : colors.loss }]}>
            {pct(meme.change24h)}
          </Text>
        </View>
      </Pressable>
    </Link>
  );
}

export const MemeRow = memo(MemeRowBase);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    padding: space[12],
    marginBottom: space[8],
    borderRadius: radii.button,
    backgroundColor: colors.surface,
    borderWidth: sizes.hairline,
    borderColor: colors.line,
  },
  thumb: {
    width: sizes.thumb,
    height: sizes.thumb,
    borderRadius: radii.chip,
    backgroundColor: colors.line,
  },
  middle: { flex: 1, gap: space[4] },
  caption: { color: colors.text, ...type.label },
  creator: { color: colors.text3, ...type.caption },
  right: { alignItems: 'flex-end', gap: space[4] },
  price: { ...type.label, ...tabular, color: colors.text },
  change: { ...type.label, ...tabular },
});

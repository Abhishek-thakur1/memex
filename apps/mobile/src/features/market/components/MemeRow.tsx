import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { colors, font, numeric, radius, space } from '@/src/lib/theme';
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
          <Text style={[styles.change, { color: up ? colors.up : colors.down }]}>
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
    gap: space.md,
    padding: 10,
    marginBottom: 10,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  thumb: { width: 64, height: 64, borderRadius: 10, backgroundColor: colors.borderStrong },
  middle: { flex: 1, gap: 4 },
  caption: { color: colors.text, fontFamily: font.bodySemibold, fontSize: 14, lineHeight: 18 },
  creator: { color: colors.textFaint, fontFamily: font.body, fontSize: 12 },
  right: { alignItems: 'flex-end', gap: 4 },
  price: { ...numeric, color: colors.text, fontSize: 14 },
  change: { ...numeric, fontSize: 12 },
});

import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { colors, font, numeric, space } from '@/src/lib/theme';
import { coins, pct } from '@/src/lib/format';
import { useMeme } from '@/src/features/market/hooks';

export default function MemeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: meme, isLoading } = useMeme(id);

  if (isLoading || !meme) return <View style={styles.screen} />;

  return (
    <View style={styles.screen}>
      <View style={styles.image} />
      <Text style={styles.caption}>{meme.caption}</Text>
      <Text style={styles.muted}>by @{meme.creatorName}</Text>
      <View style={styles.priceRow}>
        <Text style={styles.price}>{coins(meme.price)}</Text>
        <Text style={[numeric, { color: meme.change24h >= 0 ? colors.up : colors.down }]}>
          {pct(meme.change24h)}
        </Text>
      </View>
      {/* TODO (M2): chart 24h/7d, holders, your position, Like, Report, Block, Buy/Sell sheet */}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: space.xl, gap: space.sm },
  image: {
    height: 250,
    borderRadius: 18,
    backgroundColor: colors.borderStrong,
    marginBottom: space.md,
  },
  caption: { color: colors.text, fontFamily: font.bodySemibold, fontSize: 16 },
  muted: { color: colors.textFaint, fontFamily: font.body, fontSize: 12 },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: space.lg,
  },
  price: { ...numeric, color: colors.text, fontSize: 34 },
});

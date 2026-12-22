import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { colors, radii, sizes, space, tabular, type } from '@/src/theme';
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
        <Text
          style={[type.label, tabular, { color: meme.change24h >= 0 ? colors.gain : colors.loss }]}
        >
          {pct(meme.change24h)}
        </Text>
      </View>
      {/* TODO (M2): chart 24h/7d, holders, your position, Like, Report, Block, Buy/Sell sheet */}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink, padding: space[20], gap: space[8] },
  image: {
    height: sizes.memeImage,
    borderRadius: radii.card,
    backgroundColor: colors.line,
    marginBottom: space[12],
  },
  caption: { color: colors.text, ...type.label },
  muted: { color: colors.text3, ...type.caption },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: space[16],
  },
  price: { ...type.hero, ...tabular, color: colors.text },
});

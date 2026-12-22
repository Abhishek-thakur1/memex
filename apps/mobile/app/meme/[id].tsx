import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useMeme } from '@/src/features/market/hooks';
import { coins } from '@/src/lib/format';
import { colors, radii, sizes, space } from '@/src/theme';
import { Body, Caption, Change, Num, Skeleton, Title } from '@/src/ui';

export default function MemeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: meme, isError } = useMeme(id);

  if (isError) {
    return (
      <View style={styles.screen}>
        <Body color="text2">Couldn’t load this meme.</Body>
      </View>
    );
  }
  if (!meme) {
    return (
      <View style={styles.screen}>
        <Skeleton height={sizes.memeImage} radius={radii.card} />
        <Skeleton width="70%" height={space[24]} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.image} />
      <Title>{meme.caption}</Title>
      <Caption>by @{meme.creatorName}</Caption>
      <View style={styles.priceRow}>
        <Num variant="hero">{coins(meme.price)}</Num>
        <Change value={meme.change24h} />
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
    backgroundColor: colors.raised,
    marginBottom: space[12],
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: space[16],
  },
});

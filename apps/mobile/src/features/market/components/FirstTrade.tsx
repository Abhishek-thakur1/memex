import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { coins, pct } from '@/lib/format';
import { colors, fonts, sizes, space } from '@/theme';
import { Body, Button, Card, Change, Heading, Num, PressableScale, Skeleton } from '@/ui';
import { useMemes } from '../hooks';
import { MemeTile } from './MemeTile';

const MOVERS = 3;

/** Stands where the holdings go until the first trade: the three memes that are up the most. */
export function FirstTrade() {
  const { data, isError, isFetching, refetch } = useMemes('gainers');
  const none = data?.length === 0;

  return (
    <Card style={styles.card}>
      <View style={styles.title}>
        <Heading accessibilityRole="header">Make your first trade</Heading>
        <Body color="text2">
          {none
            ? 'No memes are listed yet. Check back soon, or list the first one.'
            : 'These are up the most today. Open one to see its chart and buy a few shares.'}
        </Body>
      </View>
      {data ? (
        !none && (
          <View>
            {data.slice(0, MOVERS).map((meme) => (
              <PressableScale
                key={meme.id}
                style={styles.row}
                accessibilityLabel={`${meme.caption}, ${coins(meme.price)} coins, ${pct(meme.change24h)}`}
                onPress={() => router.push({ pathname: '/meme/[id]', params: { id: meme.id } })}
              >
                <MemeTile id={meme.id} imageUrl={meme.imageUrl} />
                <Body numberOfLines={1} style={styles.caption}>
                  {meme.caption}
                </Body>
                <View style={styles.right}>
                  <Num variant="body" style={styles.strong}>
                    {coins(meme.price)}
                  </Num>
                  <Change value={meme.change24h} />
                </View>
              </PressableScale>
            ))}
          </View>
        )
      ) : isError ? (
        <Button
          label="Try again"
          variant="secondary"
          busy={isFetching}
          onPress={() => void refetch()}
        />
      ) : (
        Array.from({ length: MOVERS }, (_, i) => <Skeleton key={i} height={sizes.thumb} />)
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: space[12],
    padding: space[16],
    borderColor: colors.accentLine,
    backgroundColor: colors.accentTint,
  },
  title: { gap: space[4] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[12], paddingVertical: space[8] },
  caption: { flex: 1, fontFamily: fonts.semibold },
  right: { alignItems: 'flex-end' },
  strong: { fontFamily: fonts.semibold },
});

import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { MarketSkeleton, MarketTop } from '@/src/features/market/components/MarketTop';
import { MemeRow } from '@/src/features/market/components/MemeRow';
import { useMemes } from '@/src/features/market/hooks';
import { usePortfolio } from '@/src/features/portfolio/hooks';
import { durations, space } from '@/src/theme';
import { Body, Button, Disclaimer, Entrance, Screen } from '@/src/ui';

/** Trending rows follow the bonus row and the holdings cards in the stagger. */
const FIRST_ROW = 4;
const ENTRANCE_MS = durations.stagger * 12 + durations.base;

export default function MarketScreen() {
  const portfolio = usePortfolio();
  const memes = useMemes('trending');
  const ready = portfolio.data !== undefined && memes.data !== undefined;

  // The stagger plays once. After it, rows that scroll into view simply appear.
  const [entering, setEntering] = useState(true);
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => setEntering(false), ENTRANCE_MS);
    return () => clearTimeout(timer);
  }, [ready]);

  const refetch = () => {
    void portfolio.refetch();
    void memes.refetch();
  };

  if (portfolio.data === undefined || memes.data === undefined) {
    return (
      <Screen>
        {portfolio.isError || memes.isError ? (
          <View style={styles.error}>
            <Body color="text2">Couldn’t load the market.</Body>
            <Button label="Try again" variant="secondary" onPress={refetch} />
          </View>
        ) : (
          <MarketSkeleton />
        )}
      </Screen>
    );
  }

  return (
    <Screen>
      <FlashList
        data={memes.data}
        keyExtractor={(m) => m.id}
        renderItem={({ item, index }) => (
          <Entrance index={FIRST_ROW + index} enabled={entering}>
            <MemeRow meme={item} />
          </Entrance>
        )}
        ListHeaderComponent={<MarketTop data={portfolio.data} entering={entering} />}
        ListFooterComponent={
          <View style={styles.footer}>
            <Disclaimer />
          </View>
        }
        showsVerticalScrollIndicator={false}
        onRefresh={refetch}
        refreshing={portfolio.isRefetching || memes.isRefetching}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  footer: { paddingHorizontal: space[20], paddingVertical: space[24] },
  error: { flex: 1, justifyContent: 'center', padding: space[20], gap: space[16] },
});

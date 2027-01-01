import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { MarketSkeleton, MarketTop } from '@/features/market/components/MarketTop';
import { MemeRow } from '@/features/market/components/MemeRow';
import { useMemes } from '@/features/market/hooks';
import { usePortfolio } from '@/features/portfolio/hooks';
import { durations, space } from '@/theme';
import { Disclaimer, Entrance, ErrorState, Screen, StateView } from '@/ui';

/** Trending rows follow the holdings cards in the stagger. */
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
          <ErrorState
            what="the market"
            onRetry={refetch}
            busy={portfolio.isFetching || memes.isFetching}
          />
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
        ListEmptyComponent={
          <StateView icon="market" title="No memes listed yet" note="Check back soon." />
        }
        ListFooterComponent={
          <View style={styles.footer}>
            <Disclaimer />
          </View>
        }
        onEndReached={() => memes.hasNextPage && !memes.isFetching && void memes.fetchNextPage()}
        showsVerticalScrollIndicator={false}
        onRefresh={refetch}
        refreshing={portfolio.isRefetching || (memes.isRefetching && !memes.isFetchingNextPage)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  footer: { paddingHorizontal: space[20], paddingVertical: space[24] },
});

import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import type { PortfolioHolding } from '@memex/shared';
import { HoldingRow } from '@/features/portfolio/components/HoldingRow';
import { WorthCard } from '@/features/portfolio/components/WorthCard';
import { usePortfolio } from '@/features/portfolio/hooks';
import { radii, sizes, space } from '@/theme';
import {
  Body,
  Chip,
  Display,
  ErrorState,
  Heading,
  PressableScale,
  Screen,
  Skeleton,
  StateView,
} from '@/ui';

type Sort = 'value' | 'profit';
const SORTS: { key: Sort; label: string }[] = [
  { key: 'value', label: 'Value' },
  { key: 'profit', label: 'P/L' },
];
const by: Record<Sort, (a: PortfolioHolding, b: PortfolioHolding) => number> = {
  value: (a, b) => b.value - a.value,
  profit: (a, b) => b.profit - a.profit,
};

export default function PortfolioScreen() {
  const { data, isError, isFetching, refetch } = usePortfolio({ poll: true });
  // Only a pull shows the spinner, not the check every 5 seconds.
  const [pulling, setPulling] = useState(false);
  const pull = () => {
    setPulling(true);
    void refetch().finally(() => setPulling(false));
  };
  const [sort, setSort] = useState<Sort>('value');

  const top = (
    <View style={styles.top}>
      <Display accessibilityRole="header">Portfolio</Display>
      <PressableScale
        accessibilityLabel="Trade history"
        style={styles.link}
        onPress={() => router.push('/history')}
      >
        <Body color="text2">History</Body>
      </PressableScale>
    </View>
  );

  if (!data) {
    return (
      <Screen>
        {top}
        {isError ? (
          <ErrorState what="your portfolio" onRetry={() => void refetch()} busy={isFetching} />
        ) : (
          <View style={styles.loading}>
            <Skeleton height={sizes.memeImage} radius={radii.card} />
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} height={sizes.field} />
            ))}
          </View>
        )}
      </Screen>
    );
  }

  return (
    <Screen>
      <FlashList
        data={[...data.holdings].sort(by[sort])}
        keyExtractor={(h) => h.memeId}
        renderItem={({ item }) => <HoldingRow holding={item} />}
        ListHeaderComponent={
          <View>
            {top}
            <WorthCard data={data} />
            <View style={styles.section}>
              <Heading>Holdings · {data.holdings.length}</Heading>
              {data.holdings.length > 1 && (
                <View style={styles.sorts} accessibilityRole="tablist">
                  {SORTS.map(({ key, label }) => (
                    <Chip
                      key={key}
                      label={label}
                      accessibilityLabel={`Sort by ${label}`}
                      selected={key === sort}
                      onPress={() => setSort(key)}
                    />
                  ))}
                </View>
              )}
            </View>
          </View>
        }
        ListEmptyComponent={
          <StateView
            icon="portfolio"
            title="No memes yet"
            note="Buy your first shares and they’ll show up here."
            action="Browse the market"
            onAction={() => router.navigate('/')}
          />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.page}
        onRefresh={pull}
        refreshing={pulling}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { paddingBottom: space[24] },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space[20],
    paddingVertical: space[12],
  },
  link: { minHeight: sizes.touch, minWidth: sizes.touch, justifyContent: 'center' },
  loading: { padding: space[20], paddingTop: 0, gap: space[16] },
  section: {
    minHeight: sizes.touch,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space[20],
    marginTop: space[16],
  },
  sorts: { flexDirection: 'row' },
});

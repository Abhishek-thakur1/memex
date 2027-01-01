import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import type { TradeRecord } from '@memex/shared';
import { MemeTile } from '@/features/market/components/MemeTile';
import { useHistory } from '@/features/trade/hooks';
import { coins, shareCount } from '@/lib/format';
import { ago } from '@/lib/time';
import { colors, fonts, sizes, space } from '@/theme';
import {
  Body,
  Caption,
  ErrorState,
  Header,
  Num,
  PressableScale,
  Screen,
  Skeleton,
  StateView,
} from '@/ui';

function TradeRow({ trade }: { trade: TradeRecord }) {
  const bought = trade.side === 'buy';
  const what = `${bought ? 'Bought' : 'Sold'} ${shareCount(trade.shares)}`;
  return (
    <PressableScale
      style={styles.row}
      accessibilityLabel={`${what} of ${trade.title} for ${coins(trade.amount)} coins, ${ago(trade.at)}`}
      onPress={() => router.push({ pathname: '/meme/[id]', params: { id: trade.memeId } })}
    >
      <MemeTile id={trade.memeId} imageUrl={trade.imageUrl} />
      <View style={styles.middle}>
        <Body numberOfLines={1} style={styles.strong}>
          {trade.title}
        </Body>
        <Caption>
          {what} at {coins(trade.amount / trade.shares)}
        </Caption>
      </View>
      <View style={styles.right}>
        {/* Coins leaving or arriving. Not a gain or a loss, so no colour. */}
        <Num variant="body" style={styles.strong}>
          {bought ? '−' : '+'}
          {coins(trade.amount)}
        </Num>
        <Caption>{ago(trade.at)}</Caption>
      </View>
    </PressableScale>
  );
}

export default function HistoryScreen() {
  const history = useHistory();
  const { data, isError, isFetching, refetch } = history;
  return (
    <Screen edges={['top', 'bottom']}>
      <Header title="History" />
      {data ? (
        <FlashList
          data={data}
          keyExtractor={(t) => t.id}
          renderItem={({ item }) => <TradeRow trade={item} />}
          ListEmptyComponent={
            <StateView
              icon="portfolio"
              title="No trades yet"
              note="Everything you buy and sell is kept here."
            />
          }
          onRefresh={() => void refetch()}
          refreshing={history.isRefetching && !history.isFetchingNextPage}
          onEndReached={() => history.hasNextPage && !isFetching && void history.fetchNextPage()}
        />
      ) : isError ? (
        <ErrorState what="your history" onRetry={() => void refetch()} busy={isFetching} />
      ) : (
        <View style={styles.loading}>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} height={sizes.field} />
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    marginHorizontal: space[20],
    paddingVertical: space[12],
    borderBottomWidth: sizes.hairline,
    borderBottomColor: colors.line,
  },
  middle: { flex: 1 },
  right: { alignItems: 'flex-end' },
  strong: { fontFamily: fonts.semibold },
  loading: { padding: space[20], gap: space[16] },
});

import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { FeedCard } from '@/features/feed/components/FeedCard';
import { useMemes } from '@/features/market/hooks';
import { radii, sizes, space } from '@/theme';
import { ErrorState, Screen, Skeleton, StateView } from '@/ui';

/** Trending, one meme at a time. Following joins it as a second tab in brick 7. */
export default function SwipeScreen() {
  const [page, setPage] = useState({ width: 0, height: 0 });
  const { data, isError, isFetching, refetch, hasNextPage, fetchNextPage } = useMemes('trending');

  return (
    <Screen>
      <View
        style={styles.fill}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setPage({ width, height });
        }}
      >
        {data && page.height > 0 ? (
          data.length > 0 ? (
            <FlashList
              data={data}
              extraData={page}
              keyExtractor={(m) => m.id}
              renderItem={({ item }) => (
                // The key stops a reused card from showing the last meme's "Bought 10".
                <FeedCard key={item.id} item={item} height={page.height} width={page.width} />
              )}
              onEndReached={() => hasNextPage && !isFetching && void fetchNextPage()}
              onEndReachedThreshold={3}
              pagingEnabled
              showsVerticalScrollIndicator={false}
            />
          ) : (
            <StateView icon="swipe" title="No memes yet" note="Check back soon." />
          )
        ) : isError ? (
          <ErrorState what="the feed" onRetry={() => void refetch()} busy={isFetching} />
        ) : (
          <View style={styles.loading}>
            <Skeleton height={sizes.memeImage} radius={radii.card} />
            <Skeleton width="60%" height={sizes.avatar} />
            <Skeleton height={sizes.button} />
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  loading: { padding: space[20], gap: space[16] },
});

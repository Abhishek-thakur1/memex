import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import type { FeedTab } from '@memex/shared';
import { FeedCard } from '@/features/feed/components/FeedCard';
import { useFeed } from '@/features/feed/hooks';
import { colors, radii, sizes, space } from '@/theme';
import { Body, ErrorState, haptics, PressableScale, Screen, Skeleton, StateView } from '@/ui';

const TABS: { key: FeedTab; label: string }[] = [
  { key: 'for_you', label: 'For you' },
  { key: 'following', label: 'Following' },
];

export default function SwipeScreen() {
  const [tab, setTab] = useState<FeedTab>('for_you');
  const [page, setPage] = useState({ width: 0, height: 0 });
  const { data, isError, isFetching, refetch } = useFeed(tab);

  return (
    <Screen>
      <View style={styles.tabs} accessibilityRole="tablist">
        {TABS.map(({ key, label }) => (
          <PressableScale
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected: key === tab }}
            style={styles.tab}
            onPress={() => {
              if (key === tab) return;
              haptics.selection();
              setTab(key);
            }}
          >
            <Body color={key === tab ? 'text' : 'text3'}>{label}</Body>
            <View style={[styles.marker, key === tab && styles.markerOn]} />
          </PressableScale>
        ))}
      </View>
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
              key={tab}
              data={data}
              extraData={page}
              keyExtractor={(m) => m.id}
              renderItem={({ item }) => (
                <FeedCard item={item} height={page.height} width={page.width} />
              )}
              pagingEnabled
              showsVerticalScrollIndicator={false}
            />
          ) : (
            <StateView
              icon="swipe"
              title={tab === 'following' ? 'You’re not following anyone' : 'No memes yet'}
              note={
                tab === 'following'
                  ? 'Follow a creator in For you and their memes land here.'
                  : 'Be the first: tap + to list one.'
              }
              action={tab === 'following' ? 'Go to For you' : undefined}
              onAction={() => setTab('for_you')}
            />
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
  tabs: { flexDirection: 'row', justifyContent: 'center', gap: space[16] },
  tab: { minHeight: sizes.button, justifyContent: 'center', paddingHorizontal: space[8] },
  marker: {
    position: 'absolute',
    bottom: space[4],
    left: 0,
    right: 0,
    height: sizes.stroke,
    borderRadius: radii.pill,
  },
  markerOn: { backgroundColor: colors.text },
  fill: { flex: 1 },
  loading: { padding: space[20], gap: space[16] },
});

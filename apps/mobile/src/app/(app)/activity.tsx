import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import type { ActivityItem } from '@memex/shared';
import { ActivityRow } from '@/features/activity/components/ActivityRow';
import { useActivity } from '@/features/activity/hooks';
import { daysAgo } from '@/lib/time';
import { sizes, space } from '@/theme';
import {
  Caption,
  Chip,
  ErrorState,
  Header,
  Label,
  PressableScale,
  Screen,
  Skeleton,
  StateView,
} from '@/ui';

type Filter = 'all' | 'trades' | 'social';
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'trades', label: 'Trades' },
  { key: 'social', label: 'Social' },
];
const TRADES: ActivityItem['kind'][] = ['meme_bought', 'holding_moved', 'meme_listed'];
const SOCIAL: ActivityItem['kind'][] = ['followed', 'rank_up'];

const matches = (item: ActivityItem, filter: Filter) =>
  filter === 'all' || (filter === 'trades' ? TRADES : SOCIAL).includes(item.kind);

/** Today's items, then the rest, each under its own heading. */
function group(items: ActivityItem[]): (string | ActivityItem)[] {
  const today = items.filter((i) => daysAgo(i.at) === 0);
  const earlier = items.filter((i) => daysAgo(i.at) !== 0);
  return [
    ...(today.length > 0 ? ['Today', ...today] : []),
    ...(earlier.length > 0 ? ['Earlier', ...earlier] : []),
  ];
}

export default function ActivityScreen() {
  const [filter, setFilter] = useState<Filter>('all');
  const { data, isError, isFetching, isRefetching, refetch } = useActivity();
  const rows = data ? group(data.filter((item) => matches(item, filter))) : [];

  return (
    <Screen edges={['top', 'bottom']}>
      <Header title="Activity" />
      <View style={styles.filters} accessibilityRole="tablist">
        {FILTERS.map(({ key, label }) => (
          <Chip key={key} label={label} selected={key === filter} onPress={() => setFilter(key)} />
        ))}
      </View>
      {data ? (
        <FlashList
          data={rows}
          keyExtractor={(row) => (typeof row === 'string' ? row : row.id)}
          getItemType={(row) => (typeof row === 'string' ? 'heading' : 'item')}
          renderItem={({ item }) =>
            typeof item === 'string' ? (
              <Label color="text3" style={styles.heading} accessibilityRole="header">
                {item}
              </Label>
            ) : (
              <ActivityRow item={item} />
            )
          }
          ListEmptyComponent={
            <StateView
              icon="bell"
              title="Nothing here yet"
              note="Trades on your memes, new followers and rank changes show up here."
            />
          }
          onRefresh={() => void refetch()}
          refreshing={isRefetching}
        />
      ) : isError ? (
        <ErrorState what="your activity" onRetry={() => void refetch()} busy={isFetching} />
      ) : (
        <View style={styles.loading}>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} height={sizes.codeBox} />
          ))}
        </View>
      )}
      <PressableScale
        accessibilityRole="link"
        style={styles.footer}
        onPress={() => router.push('/settings/notifications')}
      >
        <Caption>Choose which alerts you get in Profile › Notifications</Caption>
      </PressableScale>
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', gap: space[4], paddingHorizontal: space[16] },
  heading: { paddingHorizontal: space[20], paddingTop: space[16], paddingBottom: space[8] },
  loading: { flex: 1, padding: space[20], gap: space[12] },
  footer: { minHeight: sizes.touch, alignItems: 'center', justifyContent: 'center' },
});

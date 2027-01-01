import { memo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import type { LeaderboardEntry, LeaderboardPeriod } from '@memex/shared';
import { Podium } from '@/features/leaderboard/components/Podium';
import { YouCard } from '@/features/leaderboard/components/YouCard';
import { useLeaderboard } from '@/features/leaderboard/hooks';
import { plainPct } from '@/lib/format';
import { colors, fonts, radii, sizes, space } from '@/theme';
import {
  Body,
  Caption,
  Display,
  ErrorState,
  Num,
  Screen,
  Segments,
  Skeleton,
  StateView,
} from '@/ui';

// Friends joins them with follows, in brick 7.
const TABS: { key: LeaderboardPeriod; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'all', label: 'All-time' },
];
const NOTE: Record<LeaderboardPeriod, string> = {
  today: 'Net worth gain since 00:00 IST · resets at midnight',
  all: 'Net worth gain since joining',
};
const PODIUM = 3;

const Row = memo(function Row({ entry }: { entry: LeaderboardEntry }) {
  return (
    <View
      accessible
      accessibilityLabel={`Number ${entry.rank}, ${entry.isYou ? 'you' : entry.username}, ${plainPct(entry.gainPct)}`}
      style={[styles.row, entry.isYou && styles.you]}
    >
      <Num color="text3" style={styles.rank}>
        {entry.rank}
      </Num>
      <Body numberOfLines={1} style={[styles.grow, entry.isYou && styles.strong]}>
        {entry.isYou ? 'You' : entry.username}
      </Body>
      <Num variant="body">{plainPct(entry.gainPct)}</Num>
    </View>
  );
});

export default function LeaderboardScreen() {
  const [tab, setTab] = useState<LeaderboardPeriod>('today');
  const { data, isError, isFetching, isRefetching, refetch } = useLeaderboard(tab);

  return (
    <Screen>
      <View style={styles.top}>
        <Display accessibilityRole="header">Leaderboard</Display>
        <Segments options={TABS} value={tab} onChange={setTab} />
        <Caption>{NOTE[tab]}</Caption>
      </View>
      {data ? (
        <FlashList
          // A new list for each tab, so it starts from the top.
          key={tab}
          data={data.entries.slice(PODIUM)}
          keyExtractor={(e) => String(e.rank)}
          renderItem={({ item }) => <Row entry={item} />}
          ListHeaderComponent={
            data.entries.length > 0 ? (
              <View style={styles.header}>
                {data.you && <YouCard you={data.you} />}
                <Podium entries={data.entries} />
              </View>
            ) : (
              <StateView
                icon="leaders"
                title="Nobody has traded yet"
                note="Make a trade and take the top spot."
                action="Go to the market"
                onAction={() => router.navigate('/')}
              />
            )
          }
          contentContainerStyle={styles.page}
          showsVerticalScrollIndicator={false}
          onRefresh={() => void refetch()}
          refreshing={isRefetching}
        />
      ) : isError ? (
        <ErrorState what="the leaderboard" onRetry={() => void refetch()} busy={isFetching} />
      ) : (
        <View style={styles.header}>
          <Skeleton height={sizes.codeBox + space[40]} radius={radii.card} />
          <Skeleton height={sizes.chart} />
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} height={sizes.thumb} />
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { gap: space[12], paddingHorizontal: space[20], paddingVertical: space[12] },
  header: { gap: space[16], paddingHorizontal: space[20], paddingTop: space[4] },
  page: { paddingBottom: space[24] },
  row: {
    minHeight: sizes.button,
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: space[20],
    borderBottomWidth: sizes.hairline,
    borderBottomColor: colors.line,
  },
  // The tint reaches past the text; the text stays in line with the other rows.
  you: {
    marginHorizontal: space[8],
    paddingHorizontal: space[12],
    backgroundColor: colors.accentTint,
  },
  rank: { width: sizes.thumb },
  grow: { flex: 1 },
  strong: { fontFamily: fonts.semibold },
});

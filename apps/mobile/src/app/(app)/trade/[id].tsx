import { useEffect } from 'react';
import { Linking, ScrollView, Share, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type { TradeResult } from '@memex/shared';
import { MemeTile } from '@/features/market/components/MemeTile';
import { Celebration } from '@/features/trade/components/Celebration';
import { useAlert, useTrade } from '@/features/trade/hooks';
import { coins, pct, shareCount } from '@/lib/format';
import { colors, fonts, radii, sizes, space } from '@/theme';
import {
  Body,
  Button,
  Caption,
  Card,
  Change,
  Display,
  Entrance,
  ErrorState,
  haptics,
  Header,
  Icon,
  Num,
  Screen,
  Skeleton,
  ToggleRow,
} from '@/ui';

export default function TradeCompleteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isError, isFetching, refetch } = useTrade(id);

  if (data) return <Complete result={data} />;
  return (
    <Screen edges={['top', 'bottom']}>
      <Header close />
      {isError ? (
        <ErrorState what="this trade" onRetry={() => void refetch()} busy={isFetching} />
      ) : (
        <View style={styles.page}>
          <Skeleton height={sizes.memeImage} radius={radii.card} />
          <Skeleton height={sizes.tabBar} radius={radii.card} />
        </View>
      )}
    </Screen>
  );
}

/** Opens WhatsApp, or the phone's share sheet when it isn't installed. */
async function shareCall(caption: string, change: number) {
  const message = `My MemeX call: “${caption}” ${pct(change)}. Virtual coins, just for fun.`;
  try {
    await Linking.openURL(`whatsapp://send?text=${encodeURIComponent(message)}`);
  } catch {
    await Share.share({ message }).catch(() => {});
  }
}

function Complete({ result }: { result: TradeResult }) {
  const { trade, rankBefore, rankAfter } = result;
  const bought = trade.side === 'buy';
  const alert = useAlert(trade.id, trade.memeId);
  const climbed = rankAfter < rankBefore;

  useEffect(() => haptics.success(), []);

  return (
    <Screen edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
        <Celebration color={bought ? colors.gain : colors.accent} />
        <View style={styles.title}>
          <Display style={styles.center} accessibilityRole="header">
            {bought ? 'You’re in.' : 'Sold.'} {shareCount(trade.shares)}.
          </Display>
          <Body color="text2" style={styles.center}>
            {trade.caption}
            {result.holderNumber !== null && ` · holder #${result.holderNumber}`} ·{' '}
            {coins(trade.total)} coins
          </Body>
        </View>

        <Entrance index={2}>
          <Card style={styles.card}>
            <View style={styles.grow}>
              <Caption>Today’s rank</Caption>
              <View
                style={styles.rank}
                accessible
                accessibilityLabel={
                  climbed ? `Up from ${rankBefore} to ${rankAfter}` : `Number ${rankAfter}`
                }
              >
                {climbed && (
                  <>
                    <Num variant="title">#{rankBefore}</Num>
                    <Icon name="arrow" color="text3" />
                  </>
                )}
                <Num variant="title" color={climbed ? 'gain' : 'text'}>
                  #{rankAfter}
                </Num>
              </View>
            </View>
            <View style={styles.right}>
              <Caption>Quests</Caption>
              <Num variant="body" color="accent" style={styles.strong}>
                {result.questsDone}/{result.questsTotal}
                {result.questsDone === result.questsTotal && ` · +${result.questReward}`}
              </Num>
            </View>
          </Card>
        </Entrance>
        {bought && (
          <Entrance index={4}>
            <Card style={styles.toggle}>
              <ToggleRow
                label="Alert me at ±10%"
                note="One push, at most every 6 hours"
                value={result.alertOn}
                onChange={(on) => alert.mutate(on)}
              />
            </Card>
          </Entrance>
        )}
        {bought && (
          <Entrance index={6}>
            <Card style={styles.share}>
              <View style={styles.call}>
                <MemeTile id={trade.memeId} imageUrl={trade.imageUrl} size={sizes.thumbLarge} />
                <View style={styles.grow}>
                  <Caption>My MemeX call</Caption>
                  <Body numberOfLines={1} style={styles.strong}>
                    {trade.caption}
                  </Body>
                </View>
                <Change value={result.change24h} />
              </View>
              <Button
                label="Share to WhatsApp"
                onPress={() => void shareCall(trade.caption, result.change24h)}
              />
            </Card>
          </Entrance>
        )}
      </ScrollView>
      <View style={styles.footer}>
        <Button
          label="Portfolio"
          variant="secondary"
          style={styles.grow}
          onPress={() => router.dismissTo('/portfolio')}
        />
        <Button
          label="Keep trading"
          variant="light"
          style={styles.grow}
          onPress={() => router.dismissTo('/')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { padding: space[20], gap: space[12] },
  title: { gap: space[8], paddingBottom: space[8] },
  center: { textAlign: 'center' },
  card: { flexDirection: 'row', alignItems: 'center', padding: space[16] },
  toggle: { paddingVertical: space[4], paddingHorizontal: space[16] },
  rank: { flexDirection: 'row', alignItems: 'center', gap: space[8] },
  right: { alignItems: 'flex-end', gap: space[4] },
  strong: { fontFamily: fonts.semibold },
  grow: { flex: 1 },
  share: {
    gap: space[12],
    padding: space[16],
    borderColor: colors.accentLine,
    backgroundColor: colors.accentTint,
  },
  call: { flexDirection: 'row', alignItems: 'center', gap: space[12] },
  footer: {
    flexDirection: 'row',
    gap: space[12],
    paddingHorizontal: space[20],
    paddingVertical: space[12],
  },
});

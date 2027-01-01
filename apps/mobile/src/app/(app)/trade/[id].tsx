import { useEffect } from 'react';
import { Linking, ScrollView, Share, StyleSheet, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import type { TradeReceipt } from '@memex/shared';
import { MemeTile } from '@/features/market/components/MemeTile';
import { Celebration } from '@/features/trade/components/Celebration';
import { useReceipt } from '@/features/trade/hooks';
import { coins, pct, shareCount } from '@/lib/format';
import { colors, fonts, sizes, space } from '@/theme';
import { Body, Button, Caption, Card, Change, Display, Entrance, haptics, Num, Screen } from '@/ui';

export default function TradeCompleteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const receipt = useReceipt(id);
  // Only kept until the app restarts. History has every trade.
  return receipt ? <Complete result={receipt} /> : <Redirect href="/history" />;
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

function Complete({ result }: { result: TradeReceipt }) {
  const { trade, holders, rankToday } = result;
  const bought = trade.side === 'buy';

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
            {trade.title}
            {bought && ` · ${holders} ${holders === 1 ? 'holder' : 'holders'}`} ·{' '}
            {coins(trade.amount)} coins
          </Body>
        </View>

        {/* Quests and price alerts join this in brick 6. */}
        {rankToday !== null && (
          <Entrance index={2}>
            <Card style={styles.card}>
              <Body color="text2" style={styles.grow}>
                Today’s rank
              </Body>
              <Num variant="title">#{rankToday}</Num>
            </Card>
          </Entrance>
        )}
        {bought && (
          <Entrance index={4}>
            <Card style={styles.share}>
              <View style={styles.call}>
                <MemeTile id={trade.memeId} imageUrl={trade.imageUrl} size={sizes.thumbLarge} />
                <View style={styles.grow}>
                  <Caption>My MemeX call</Caption>
                  <Body numberOfLines={1} style={styles.strong}>
                    {trade.title}
                  </Body>
                </View>
                <Change value={result.change24h} />
              </View>
              <Button
                label="Share to WhatsApp"
                onPress={() => void shareCall(trade.title, result.change24h)}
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

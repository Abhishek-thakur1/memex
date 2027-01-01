import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import type { PortfolioHolding } from '@memex/shared';
import { MemeTile } from '@/features/market/components/MemeTile';
import { coins, pct } from '@/lib/format';
import { fonts, sizes, space } from '@/theme';
import { Card, Change, Label, Num, PressableScale } from '@/ui';

export function HoldingCard({ holding }: { holding: PortfolioHolding }) {
  const { memeId, title, imageUrl, value, profitPct } = holding;
  return (
    <PressableScale
      accessibilityLabel={`${title}, worth ${coins(value)} coins, ${pct(profitPct)}`}
      onPress={() => router.push({ pathname: '/meme/[id]', params: { id: memeId } })}
    >
      <Card style={styles.card}>
        <View style={styles.top}>
          <MemeTile id={memeId} imageUrl={imageUrl} size={sizes.tile} />
          <Label numberOfLines={1} style={styles.caption}>
            {title}
          </Label>
        </View>
        <View>
          <Num variant="body" style={styles.value}>
            {coins(value)}
          </Num>
          <Change value={profitPct} />
        </View>
      </Card>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { width: sizes.holdingCard, gap: space[8] },
  top: { flexDirection: 'row', alignItems: 'center', gap: space[8] },
  caption: { flex: 1 },
  value: { fontFamily: fonts.semibold },
});

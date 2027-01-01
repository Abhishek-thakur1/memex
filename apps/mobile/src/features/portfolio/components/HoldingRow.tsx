import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import type { PortfolioHolding } from '@memex/shared';
import { MemeTile } from '@/features/market/components/MemeTile';
import { coins, pct, shareCount } from '@/lib/format';
import { colors, fonts, sizes, space } from '@/theme';
import { Body, Caption, Change, Num, PressableScale, Sparkline } from '@/ui';

function HoldingRowBase({ holding }: { holding: PortfolioHolding }) {
  const { memeId, title, imageUrl, shares, cost, value, profitPct, spark } = holding;
  return (
    <PressableScale
      style={styles.row}
      accessibilityLabel={`${title}, ${shareCount(shares)}, worth ${coins(value)} coins, ${pct(profitPct)}`}
      onPress={() => router.push({ pathname: '/meme/[id]', params: { id: memeId } })}
    >
      <MemeTile id={memeId} imageUrl={imageUrl} size={sizes.thumbLarge} />
      <View style={styles.middle}>
        <Body numberOfLines={1} style={styles.strong}>
          {title}
        </Body>
        <Caption>
          {shares} sh · avg {coins(cost / shares)}
        </Caption>
      </View>
      <Sparkline data={spark} up={(spark.at(-1) ?? 0) >= (spark[0] ?? 0)} />
      <View style={styles.right}>
        <Num variant="body" style={styles.strong}>
          {coins(value)}
        </Num>
        <Change value={profitPct} />
      </View>
    </PressableScale>
  );
}
export const HoldingRow = memo(HoldingRowBase);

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
});

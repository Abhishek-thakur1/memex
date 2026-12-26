import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import type { Holding } from '@memex/shared';
import { MemeTile } from '@/features/market/components/MemeTile';
import { coins, pct, shareCount } from '@/lib/format';
import { colors, fonts, sizes, space } from '@/theme';
import { Body, Caption, Change, Num, PressableScale, Sparkline } from '@/ui';

function HoldingRowBase({ holding }: { holding: Holding }) {
  const { memeId, caption, imageUrl, shares, avgPrice, value, changePct, spark } = holding;
  return (
    <PressableScale
      style={styles.row}
      accessibilityLabel={`${caption}, ${shareCount(shares)}, worth ${coins(value)} coins, ${pct(changePct)}`}
      onPress={() => router.push({ pathname: '/meme/[id]', params: { id: memeId } })}
    >
      <MemeTile id={memeId} imageUrl={imageUrl} size={sizes.thumbLarge} />
      <View style={styles.middle}>
        <Body numberOfLines={1} style={styles.strong}>
          {caption}
        </Body>
        <Caption>
          {shares} sh · avg {coins(avgPrice)}
        </Caption>
      </View>
      <Sparkline data={spark} up={changePct >= 0} />
      <View style={styles.right}>
        <Num variant="body" style={styles.strong}>
          {coins(value)}
        </Num>
        <Change value={changePct} />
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

import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { MemeTile } from '@/src/features/market/components/MemeTile';
import { coins, pct } from '@/src/lib/format';
import { fonts, sizes, space } from '@/src/theme';
import { Card, Change, Label, Num, PressableScale } from '@/src/ui';
import type { Holding } from '../types';

export function HoldingCard({ holding }: { holding: Holding }) {
  const { memeId, caption, value, changePct } = holding;
  return (
    <PressableScale
      accessibilityLabel={`${caption}, worth ${coins(value)} coins, ${pct(changePct)}`}
      onPress={() => router.push({ pathname: '/meme/[id]', params: { id: memeId } })}
    >
      <Card style={styles.card}>
        <View style={styles.top}>
          <MemeTile id={memeId} size={sizes.tile} />
          <Label numberOfLines={1} style={styles.caption}>
            {caption}
          </Label>
        </View>
        <View>
          <Num variant="body" style={styles.value}>
            {coins(value)}
          </Num>
          <Change value={changePct} />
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

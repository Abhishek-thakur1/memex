import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import type { MemeSummary } from '@memex/shared';
import { coins, pct } from '@/lib/format';
import { colors, fonts, sizes, space } from '@/theme';
import { Body, Caption, Change, Num, PressableScale } from '@/ui';

import { MemeTile } from './MemeTile';

function MemeRowBase({ meme }: { meme: MemeSummary }) {
  return (
    <PressableScale
      style={styles.row}
      accessibilityLabel={`${meme.title}, ${coins(meme.price)} coins, ${pct(meme.change24h)}`}
      onPress={() => router.push({ pathname: '/meme/[id]', params: { id: meme.id } })}
    >
      <MemeTile id={meme.id} imageUrl={meme.imageUrl} />
      <View style={styles.middle}>
        <Body style={styles.strong} numberOfLines={1}>
          {meme.title}
        </Body>
        <Caption>@{meme.creatorName}</Caption>
      </View>
      <View style={styles.right}>
        <Num variant="body" style={styles.strong}>
          {coins(meme.price)}
        </Num>
        <Change value={meme.change24h} />
      </View>
    </PressableScale>
  );
}

export const MemeRow = memo(MemeRowBase);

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

import { StyleSheet, View } from 'react-native';
import type { Ranking } from '@memex/shared';
import { useSession } from '@/features/auth/session';
import { plainPct } from '@/lib/format';
import { colors, fonts, sizes, space } from '@/theme';
import { Avatar, Body, Caption, Card, Num } from '@/ui';

export function YouCard({ you }: { you: NonNullable<Ranking['you']> }) {
  const user = useSession();
  const { next } = you;
  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <Avatar name={user?.username ?? 'You'} ring={colors.accent} size={sizes.thumbLarge} />
        <View style={styles.grow}>
          <Body style={styles.strong}>You · #{you.rank}</Body>
          <Caption color="text2">
            {!next
              ? 'Nobody above you. Enjoy the view.'
              : next.gapPct === 0
                ? `Level with @${next.username} (#${next.rank})`
                : `Gain ${next.gapPct.toFixed(1)}% more to pass @${next.username} (#${next.rank})`}
          </Caption>
        </View>
        <Num variant="body" style={styles.strong}>
          {plainPct(you.gainPct)}
        </Num>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: space[12],
    padding: space[16],
    borderColor: colors.accentLine,
    backgroundColor: colors.accentTint,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[12] },
  grow: { flex: 1 },
  strong: { fontFamily: fonts.semibold },
});

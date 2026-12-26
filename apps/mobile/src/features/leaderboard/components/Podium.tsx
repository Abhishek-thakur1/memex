import { StyleSheet, View } from 'react-native';
import type { LeaderboardEntry } from '@memex/shared';
import { plainPct } from '@/lib/format';
import { colors, radii, sizes, space } from '@/theme';
import { Avatar, Caption, Entrance, Label, Num } from '@/ui';

/** Left to right: second, first, third. */
const PLACES = [
  { at: 1, metal: colors.silver, height: 68 },
  { at: 0, metal: colors.gold, height: 96 },
  { at: 2, metal: colors.bronze, height: 52 },
];

export function Podium({ entries }: { entries: readonly LeaderboardEntry[] }) {
  return (
    <View style={styles.row}>
      {PLACES.map(({ at, metal, height }) => {
        const entry = entries[at];
        if (!entry) return <View key={at} style={styles.place} />;
        return (
          <Entrance key={at} index={2 - at} style={styles.place}>
            <View
              accessible
              accessibilityLabel={`Number ${entry.rank}, ${entry.username}, ${plainPct(entry.gainPct)}`}
              style={styles.person}
            >
              <Avatar name={entry.username} ring={metal} size={sizes.field} />
              <Label numberOfLines={1}>{entry.isYou ? 'You' : entry.username}</Label>
              <Caption>{plainPct(entry.gainPct)}</Caption>
              <View style={[styles.block, { height }]}>
                <Num variant="title" style={{ color: metal }}>
                  {entry.rank}
                </Num>
              </View>
            </View>
          </Entrance>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: space[12] },
  place: { flex: 1 },
  person: { alignItems: 'center', gap: space[4] },
  block: {
    alignSelf: 'stretch',
    alignItems: 'center',
    marginTop: space[4],
    paddingTop: space[8],
    borderTopLeftRadius: radii.button,
    borderTopRightRadius: radii.button,
    borderWidth: sizes.hairline,
    borderBottomWidth: 0,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
});

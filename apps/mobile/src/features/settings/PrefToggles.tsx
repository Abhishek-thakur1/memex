import { StyleSheet, View } from 'react-native';
import type { NotificationPrefs } from '@memex/shared';
import { colors, sizes, space } from '@/theme';
import { Card, ToggleRow } from '@/ui';

const ROWS: { key: keyof NotificationPrefs; label: string; note: string }[] = [
  {
    key: 'holdingsMove',
    label: 'Holdings move ±10%',
    note: 'At most once per meme every 6 hours',
  },
  {
    key: 'listingResult',
    label: 'Your meme is listed or rejected',
    note: 'Right after the safety check',
  },
  { key: 'dailyBonus', label: 'Daily bonus reminder', note: 'Once a day, only if unclaimed' },
];

type Props = { value: NotificationPrefs; onChange: (next: NotificationPrefs) => void };

export function PrefToggles({ value, onChange }: Props) {
  return (
    <Card style={styles.card}>
      {ROWS.map(({ key, label, note }, i) => (
        <View key={key} style={i > 0 && styles.divided}>
          <ToggleRow
            label={label}
            note={note}
            value={value[key]}
            onChange={(on) => onChange({ ...value, [key]: on })}
          />
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { paddingVertical: space[4], paddingHorizontal: space[16] },
  divided: { borderTopWidth: sizes.hairline, borderTopColor: colors.line },
});

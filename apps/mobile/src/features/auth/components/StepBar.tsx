import { StyleSheet, View } from 'react-native';
import { colors, radii, space } from '@/theme';
import { Caption } from '@/ui';

/** "Step 2 of 3" with a bar for each step. Step 1 was the email. */
export function StepBar({ step, of = 3 }: { step: number; of?: number }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`Step ${step} of ${of}`}>
      {Array.from({ length: of }, (_, i) => (
        <View key={i} style={[styles.bar, i < step && styles.on]} />
      ))}
      <Caption style={styles.text}>
        Step {step} of {of}
      </Caption>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    paddingHorizontal: space[24],
    paddingVertical: space[16],
  },
  bar: { flex: 1, height: space[4], borderRadius: radii.pill, backgroundColor: colors.line },
  on: { backgroundColor: colors.accent },
  text: { marginLeft: space[8] },
});

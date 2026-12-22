import { StyleSheet, View } from 'react-native';
import { colors, radii, sizes, space } from '@/src/theme';
import { Caption } from './Text';

export function Disclaimer() {
  return (
    <View style={styles.pill}>
      <View style={styles.dot} />
      <Caption color="text2" style={styles.text}>
        Virtual coins · not real money · not financial advice
      </Caption>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: space[8],
    paddingHorizontal: space[12],
    paddingVertical: space[8],
    borderRadius: radii.chip,
    backgroundColor: colors.surface,
    borderWidth: sizes.hairline,
    borderColor: colors.line,
  },
  dot: {
    width: sizes.dot,
    height: sizes.dot,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
  },
  text: { flexShrink: 1 },
});

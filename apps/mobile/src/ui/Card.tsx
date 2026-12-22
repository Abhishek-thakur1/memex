import { StyleSheet, View, type ViewProps } from 'react-native';
import { colors, radii, sizes, space } from '@/src/theme';

export function Card({ style, ...rest }: ViewProps) {
  return <View {...rest} style={[styles.card, style]} />;
}

const styles = StyleSheet.create({
  card: {
    padding: space[12],
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: sizes.hairline,
    borderColor: colors.line,
  },
});

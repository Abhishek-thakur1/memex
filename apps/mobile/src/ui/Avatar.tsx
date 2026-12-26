import { StyleSheet, Text, View } from 'react-native';
import { avatarColors, colors, fonts, radii, sizes } from '@/theme';

type Props = {
  name: string;
  /** Filled with the trader's colour. Without one it is dark with a coloured ring. */
  color?: keyof typeof avatarColors;
  ring?: string;
  size?: number;
};

/** The first letter of a trader's name in a circle. */
export function Avatar({ name, color, ring, size = sizes.avatar }: Props) {
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          backgroundColor: color ? avatarColors[color] : colors.raised,
        },
        ring !== undefined && { borderWidth: sizes.stroke, borderColor: ring },
      ]}
    >
      <Text
        allowFontScaling={false}
        style={[styles.letter, { fontSize: size * 0.4, color: color ? colors.ink : colors.text }]}
      >
        {(name[0] ?? '?').toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center', borderRadius: radii.pill },
  letter: { fontFamily: fonts.bold, includeFontPadding: false },
});

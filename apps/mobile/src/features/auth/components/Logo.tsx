import { StyleSheet, View } from 'react-native';
import { colors, radii, sizes } from '@/theme';
import { Icon } from '@/ui';

export function Logo({ size = sizes.thumbLarge }: { size?: number }) {
  return (
    <View style={[styles.box, { width: size, height: size }]}>
      <Icon name="market" color="onAccent" size={size / 2} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.button,
    backgroundColor: colors.accent,
  },
});

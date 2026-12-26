import { StyleSheet } from 'react-native';
import { colors, sizes, space, type ColorToken } from '@/theme';
import { Body, Icon, PressableScale } from '@/ui';

type Props = { label: string; color?: ColorToken; onPress: () => void };

export function SettingsRow({ label, color = 'text', onPress }: Props) {
  return (
    <PressableScale style={styles.row} onPress={onPress}>
      <Body color={color}>{label}</Body>
      <Icon name="right" color="text3" />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: sizes.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: space[8],
    borderBottomWidth: sizes.hairline,
    borderBottomColor: colors.line,
  },
});

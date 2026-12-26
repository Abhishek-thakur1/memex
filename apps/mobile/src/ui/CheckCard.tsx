import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, fonts, radii, sizes, space } from '@/theme';
import { haptics } from './haptics';
import { Icon } from './Icon';
import { PressableScale } from './PressableScale';
import { Body, Caption } from './Text';

type Props = {
  label: string;
  note: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  children?: ReactNode;
};

/** A statement to agree to, with a checkbox. The whole card is the button. */
export function CheckCard({ label, note, checked, onChange, children }: Props) {
  return (
    <PressableScale
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityHint={note}
      accessibilityState={{ checked }}
      style={[styles.card, checked && styles.cardOn]}
      onPress={() => {
        haptics.selection();
        onChange(!checked);
      }}
    >
      <View style={[styles.box, checked && styles.boxOn]}>
        {checked && <Icon name="done" color="onAccent" size={space[16]} />}
      </View>
      <View style={styles.text}>
        <Body style={styles.label}>{label}</Body>
        <Caption>{note}</Caption>
        {children}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: space[12],
    padding: space[16],
    borderRadius: radii.button,
    borderWidth: sizes.hairline,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  cardOn: { borderColor: colors.accentLine },
  box: {
    width: sizes.checkbox,
    height: sizes.checkbox,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: space[8],
    borderWidth: sizes.hairline,
    borderColor: colors.track,
  },
  boxOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  text: { flex: 1, gap: space[4] },
  label: { fontFamily: fonts.semibold },
});

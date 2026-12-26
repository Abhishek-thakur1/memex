import { StyleSheet } from 'react-native';
import { colors, radii, sizes, space } from '@/theme';
import { haptics } from './haptics';
import { PressableScale, type PressableScaleProps } from './PressableScale';
import { Label } from './Text';

type Props = Omit<PressableScaleProps, 'children' | 'onPress'> & {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** One of several (radio) unless more than one can be on at once. */
  multiple?: boolean;
};

/** An outlined choice that turns accent when picked: tags, share amounts, report reasons. */
export function PickChip({ label, selected, onPress, multiple = false, style, ...rest }: Props) {
  return (
    <PressableScale
      accessibilityRole={multiple ? 'checkbox' : 'radio'}
      accessibilityState={{ checked: selected, disabled: rest.disabled ?? false }}
      {...rest}
      onPress={() => {
        haptics.selection();
        onPress();
      }}
      style={[styles.chip, selected && styles.on, style]}
    >
      <Label color={rest.disabled ? 'text3' : selected ? 'accent' : 'text'}>{label}</Label>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: sizes.touch,
    paddingHorizontal: space[12],
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.chip,
    borderWidth: sizes.hairline,
    borderColor: colors.line,
  },
  on: { borderColor: colors.accent, backgroundColor: colors.accentTint },
});

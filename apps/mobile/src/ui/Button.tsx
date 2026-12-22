import { StyleSheet } from 'react-native';
import { colors, fonts, radii, sizes, space, type, type ColorToken } from '@/src/theme';
import { haptics } from './haptics';
import { PressableScale, type PressableScaleProps } from './PressableScale';
import { Body } from './Text';

type Variant = 'primary' | 'buy' | 'secondary';

export type ButtonProps = Omit<PressableScaleProps, 'children'> & {
  label: string;
  variant?: Variant;
  /** 44 high instead of 52, for buttons inside a row. */
  compact?: boolean;
};

const textColor: Record<Variant, ColorToken> = {
  primary: 'onAccent',
  buy: 'onGain',
  secondary: 'text',
};

export function Button({
  label,
  variant = 'primary',
  compact = false,
  disabled,
  style,
  onPressIn,
  ...rest
}: ButtonProps) {
  return (
    <PressableScale
      {...rest}
      disabled={disabled}
      accessibilityState={{ disabled: disabled ?? false }}
      onPressIn={(e) => {
        haptics.confirm();
        onPressIn?.(e);
      }}
      style={[
        styles.base,
        styles[variant],
        compact && styles.compact,
        disabled && styles.off,
        style,
      ]}
    >
      <Body
        color={disabled ? 'text2' : textColor[variant]}
        style={compact ? styles.compactLabel : styles.label}
      >
        {label}
      </Body>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: sizes.button,
    paddingHorizontal: space[20],
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compact: { minHeight: sizes.touch, paddingHorizontal: space[16], borderRadius: radii.chip },
  off: { backgroundColor: colors.raised },
  primary: { backgroundColor: colors.accent },
  buy: { backgroundColor: colors.gain },
  secondary: {
    backgroundColor: colors.surface,
    borderWidth: sizes.hairline,
    borderColor: colors.line,
  },
  label: { fontFamily: fonts.semibold },
  compactLabel: { ...type.label },
});

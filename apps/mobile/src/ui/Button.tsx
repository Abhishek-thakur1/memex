import { StyleSheet } from 'react-native';
import { colors, fonts, radii, sizes, space, type, type ColorToken } from '@/theme';
import { haptics } from './haptics';
import { PressableScale, type PressableScaleProps } from './PressableScale';
import { Body, Num } from './Text';

type Variant = 'primary' | 'buy' | 'secondary' | 'light' | 'danger';

export type ButtonProps = Omit<PressableScaleProps, 'children'> & {
  label: string;
  variant?: Variant;
  /** Waiting for an answer: can't be pressed, but keeps its colour. */
  busy?: boolean;
  /** A second, smaller line, like the cost of a one-tap buy. */
  detail?: string;
  /** 44 high instead of 52, for buttons inside a row. */
  compact?: boolean;
};

const textColor: Record<Variant, ColorToken> = {
  primary: 'onAccent',
  buy: 'onGain',
  secondary: 'text',
  light: 'ink',
  danger: 'ink',
};

export function Button({
  label,
  variant = 'primary',
  compact = false,
  busy = false,
  detail,
  disabled,
  style,
  onPressIn,
  ...rest
}: ButtonProps) {
  return (
    <PressableScale
      {...rest}
      disabled={disabled || busy}
      accessibilityState={{ disabled: disabled ?? false, busy }}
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
      {detail !== undefined && (
        <Num variant="caption" color={disabled ? 'text2' : textColor[variant]}>
          {detail}
        </Num>
      )}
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
  compact: { minHeight: sizes.touch, paddingHorizontal: space[16], borderRadius: radii.button },
  off: { backgroundColor: colors.raised },
  primary: { backgroundColor: colors.accent },
  buy: { backgroundColor: colors.gain },
  secondary: {
    backgroundColor: colors.surface,
    borderWidth: sizes.hairline,
    borderColor: colors.line,
  },
  light: { backgroundColor: colors.text },
  // Only for deleting the account.
  danger: { backgroundColor: colors.loss },
  label: { fontFamily: fonts.semibold },
  compactLabel: { ...type.label },
});

import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { colors, fonts, radii, sizes, space, type, type ColorToken } from '@/theme';
import { Body, Caption, Label } from './Text';

export type TextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  /** Right of the label, like "12/120". */
  counter?: string;
  /** Inside the box before the text, like "@". */
  prefix?: string;
  hint?: string;
  tone?: 'plain' | 'good' | 'bad';
};

const hintColor: Record<NonNullable<TextFieldProps['tone']>, ColorToken> = {
  plain: 'text3',
  good: 'gain',
  bad: 'loss',
};

export function TextField({
  label,
  counter,
  prefix,
  hint,
  tone = 'plain',
  onFocus,
  onBlur,
  ...rest
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const border =
    tone === 'bad' ? colors.loss : focused || tone === 'good' ? colors.accent : colors.line;
  return (
    <View style={styles.field}>
      <View style={styles.top}>
        <Label color="text2">{label}</Label>
        {counter !== undefined && <Caption>{counter}</Caption>}
      </View>
      <View style={[styles.box, { borderColor: border }]}>
        {prefix !== undefined && <Body color="text2">{prefix}</Body>}
        <TextInput
          {...rest}
          accessibilityLabel={label}
          accessibilityHint={hint}
          placeholderTextColor={colors.text3}
          selectionColor={colors.accent}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={styles.input}
        />
      </View>
      {hint !== undefined && (
        <Caption color={hintColor[tone]} accessibilityLiveRegion="polite">
          {hint}
        </Caption>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space[8] },
  top: { flexDirection: 'row', justifyContent: 'space-between' },
  box: {
    minHeight: sizes.field,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space[16],
    borderRadius: radii.button,
    borderWidth: sizes.hairline,
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    paddingVertical: space[12],
    paddingHorizontal: 0,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: type.body.fontSize,
  },
});

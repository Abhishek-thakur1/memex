import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { colors, radii, sizes, space } from '@/theme';
import { Num } from '@/ui';

export const CODE_LENGTH = 6;

type Props = {
  value: string;
  onChange: (code: string) => void;
  state: 'typing' | 'good' | 'bad';
};

/** Six boxes drawn over one invisible number field, so paste and one-time-code autofill work. */
export function CodeInput({ value, onChange, state }: Props) {
  const [focused, setFocused] = useState(false);
  const active = Math.min(value.length, CODE_LENGTH - 1);

  const border = (i: number) => {
    if (state === 'good') return colors.gain;
    if (state === 'bad') return colors.loss;
    return focused && i === active ? colors.accent : colors.line;
  };

  return (
    <View>
      <View style={styles.boxes} importantForAccessibility="no-hide-descendants">
        {Array.from({ length: CODE_LENGTH }, (_, i) => (
          <View key={i} style={[styles.box, { borderColor: border(i) }]}>
            <Num variant="title" allowFontScaling={false}>
              {value[i] ?? ''}
            </Num>
          </View>
        ))}
      </View>
      <TextInput
        autoFocus
        accessibilityLabel="6-digit code"
        value={value}
        onChangeText={(text) => onChange(text.replace(/\D/g, '').slice(0, CODE_LENGTH))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        importantForAutofill="yes"
        caretHidden
        editable={state !== 'good'}
        style={styles.hidden}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  boxes: { flexDirection: 'row', gap: space[8] },
  box: {
    flex: 1,
    height: sizes.codeBox,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.button,
    borderWidth: sizes.hairline,
    backgroundColor: colors.surface,
  },
  hidden: { ...StyleSheet.absoluteFill, opacity: 0 },
});

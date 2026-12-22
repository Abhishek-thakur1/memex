import { StyleSheet, TextInput, View, type TextInputProps, type TextStyle } from 'react-native';
import Animated, {
  useAnimatedProps,
  type AnimatedStyle,
  type DerivedValue,
} from 'react-native-reanimated';
import { colors, tabular, type, type ColorToken, type TypeToken } from '@/theme';
import { Num } from './Text';

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

type Props = {
  text: DerivedValue<string>;
  /** Gives the box its size, and is what screen readers read. Use the final or widest text. */
  label: string;
  variant?: TypeToken;
  color?: ColorToken;
  align?: 'left' | 'center' | 'right';
  allowFontScaling?: boolean;
  style?: AnimatedStyle<TextStyle>;
};

/**
 * Text that changes on the UI thread without a React render. A hidden Text sizes the box; the
 * visible digits are a read-only TextInput, the one native text an animation can rewrite each
 * frame.
 */
export function AnimatedText({
  text,
  label,
  variant = 'label',
  color = 'text',
  align = 'left',
  allowFontScaling = true,
  style,
}: Props) {
  const animatedProps = useAnimatedProps(() => {
    const now = text.get();
    // `text` is a native prop that TextInput's types leave out.
    return { text: now, defaultValue: now } as Partial<TextInputProps>;
  });
  return (
    <View>
      <Num
        variant={variant}
        style={styles.hidden}
        numberOfLines={1}
        allowFontScaling={allowFontScaling}
      >
        {label}
      </Num>
      <AnimatedTextInput
        editable={false}
        allowFontScaling={allowFontScaling}
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        underlineColorAndroid={colors.transparent}
        animatedProps={animatedProps}
        style={[
          type[variant],
          tabular,
          styles.text,
          { textAlign: align, color: colors[color] },
          style,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  hidden: { opacity: 0 },
  text: {
    ...StyleSheet.absoluteFill,
    padding: 0,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
});

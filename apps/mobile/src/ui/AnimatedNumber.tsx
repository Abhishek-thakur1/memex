import { useEffect, useRef } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { coins } from '@/src/lib/format';
import { colors, durations, easings, tabular, type, type TypeToken } from '@/src/theme';
import { reducedFade } from './motion';
import { Num } from './Text';

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

export type AnimatedNumberProps = {
  value: number;
  variant?: TypeToken;
  align?: 'left' | 'right';
  /** Turn off to follow a finger: the number then jumps straight to each value, unflashed. */
  animate?: boolean;
};

/**
 * Rolls from the old value to the new one and briefly flashes gain or loss colour.
 * A hidden Text gives the box its size and is what screen readers read; the visible digits are
 * a read-only TextInput, the one native text a UI-thread animation can rewrite each frame.
 */
export function AnimatedNumber({
  value,
  variant = 'hero',
  align = 'left',
  animate = true,
}: AnimatedNumberProps) {
  const reduced = useReducedMotion();
  const shown = useSharedValue(value);
  const flash = useSharedValue(0);
  const rising = useSharedValue(true);
  const last = useRef({ value, animate });

  useEffect(() => {
    const { value: from, animate: wasAnimated } = last.current;
    last.current = { value, animate };
    if (from === value) return;

    // Letting go of the chart returns to the latest value. That isn't a price change: no flash.
    if (!animate || !wasAnimated) {
      flash.set(0);
      shown.set(value);
      return;
    }
    rising.set(value > from);
    if (reduced) {
      shown.set(value);
      flash.set(withSequence(reducedFade(1), reducedFade(0)));
      return;
    }
    shown.set(withTiming(value, { duration: durations.base * 2, easing: easings.standard }));
    flash.set(
      withSequence(
        withTiming(1, { duration: durations.fast }),
        withTiming(0, { duration: durations.base * 2 }),
      ),
    );
  }, [value, animate, reduced, shown, flash, rising]);

  const animatedProps = useAnimatedProps(() => {
    const text = coins(shown.get());
    // `text` is a native prop that TextInput's types leave out.
    return { text, defaultValue: text } as Partial<TextInputProps>;
  });
  const color = useAnimatedStyle(() => ({
    color: interpolateColor(
      flash.get(),
      [0, 1],
      [colors.text, rising.get() ? colors.gain : colors.loss],
    ),
  }));

  return (
    <View style={align === 'right' ? styles.right : styles.left}>
      <Num variant={variant} style={styles.hidden} numberOfLines={1}>
        {coins(value)}
      </Num>
      <AnimatedTextInput
        editable={false}
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        underlineColorAndroid={colors.transparent}
        animatedProps={animatedProps}
        style={[type[variant], tabular, styles.digits, { textAlign: align }, color]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  left: { alignSelf: 'flex-start' },
  right: { alignSelf: 'flex-end' },
  hidden: { opacity: 0 },
  digits: {
    ...StyleSheet.absoluteFill,
    padding: 0,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
});

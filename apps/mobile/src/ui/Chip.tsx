import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { colors, durations, easings, radii, sizes, space, type } from '@/src/theme';
import { haptics } from './haptics';
import { reducedFade } from './motion';
import { PressableScale, type PressableScaleProps } from './PressableScale';

export type ChipProps = Omit<PressableScaleProps, 'children' | 'onPress'> & {
  label: string;
  selected: boolean;
  onPress: () => void;
};

/** One choice in a row, like 1D / 1W / 1M / ALL. Selected is white with ink text. */
export function Chip({ label, selected, onPress, style, ...rest }: ChipProps) {
  const reduced = useReducedMotion();
  const on = useSharedValue(selected ? 1 : 0);

  useEffect(() => {
    const to = selected ? 1 : 0;
    on.set(
      reduced
        ? reducedFade(to)
        : withTiming(to, { duration: durations.fast, easing: easings.standard }),
    );
  }, [selected, reduced, on]);

  const fill = useAnimatedStyle(() => ({ opacity: on.get() }));
  const text = useAnimatedStyle(() => ({
    color: interpolateColor(on.get(), [0, 1], [colors.text2, colors.ink]),
  }));

  return (
    <PressableScale
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      hitSlop={{ top: space[4], bottom: space[4] }}
      {...rest}
      onPress={() => {
        if (!selected) haptics.selection();
        onPress();
      }}
      style={[styles.chip, style]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, styles.fill, fill]} />
      <Animated.Text style={[type.label, text]}>{label}</Animated.Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    height: sizes.chip,
    minWidth: sizes.touch,
    paddingHorizontal: space[12],
    alignItems: 'center',
    justifyContent: 'center',
  },
  fill: { borderRadius: radii.chip, backgroundColor: colors.text },
});

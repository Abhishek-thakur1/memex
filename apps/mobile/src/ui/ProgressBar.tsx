import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { colors, durations, easings, radii, sizes } from '@/theme';

/** Fills from the left to `value` (0 to 1). */
export function ProgressBar({ value, label }: { value: number; label: string }) {
  const reduced = useReducedMotion();
  const shown = useSharedValue(reduced ? value : 0);
  useEffect(() => {
    shown.set(
      reduced ? value : withTiming(value, { duration: durations.hero, easing: easings.standard }),
    );
  }, [value, reduced, shown]);
  const fill = useAnimatedStyle(() => ({ width: `${shown.get() * 100}%` }));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
      style={styles.track}
    >
      <Animated.View style={[styles.fill, fill]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: sizes.bar,
    overflow: 'hidden',
    borderRadius: radii.pill,
    backgroundColor: colors.line,
  },
  fill: { height: '100%', borderRadius: radii.pill, backgroundColor: colors.accent },
});

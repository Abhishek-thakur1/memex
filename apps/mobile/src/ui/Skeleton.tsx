import { useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { colors, durations, radii } from '@/src/theme';

type Props = {
  width?: DimensionValue;
  height: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
};

/** A placeholder with a light sweeping across. Use it wherever a spinner would go. */
export function Skeleton({ width = '100%', height, radius = radii.chip, style }: Props) {
  const reduced = useReducedMotion();
  const [measured, setMeasured] = useState(0);
  const sweep = useSharedValue(0);

  useEffect(() => {
    if (reduced) return;
    sweep.set(
      withRepeat(withTiming(1, { duration: durations.shimmer, easing: Easing.linear }), -1),
    );
    return () => cancelAnimation(sweep);
  }, [reduced, sweep]);

  const animated = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(sweep.get(), [0, 1], [-measured, measured]) }],
  }));

  return (
    <View
      accessible
      accessibilityLabel="Loading"
      onLayout={(e) => setMeasured(e.nativeEvent.layout.width)}
      style={[styles.box, { width, height, borderRadius: radius }, style]}
    >
      {!reduced && measured > 0 && (
        <Animated.View style={[StyleSheet.absoluteFill, styles.light, animated]} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden', backgroundColor: colors.raised },
  light: {
    backgroundImage: `linear-gradient(90deg, ${colors.raised}, ${colors.line}, ${colors.raised})`,
  },
});

import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { durations, easings, opacities, pressScale } from '@/src/theme';
import { reducedFade } from './motion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type PressableScaleProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
};

/** Every tappable thing shrinks to 0.97 while pressed (or dims, with reduced motion). */
export function PressableScale({ style, onPressIn, onPressOut, ...rest }: PressableScaleProps) {
  const reduced = useReducedMotion();
  const pressed = useSharedValue(0);

  const animated = useAnimatedStyle(() =>
    reduced
      ? { opacity: 1 - pressed.get() * (1 - opacities.pressed) }
      : { transform: [{ scale: 1 - pressed.get() * (1 - pressScale) }] },
  );

  const animateTo = (to: number) =>
    pressed.set(
      reduced
        ? reducedFade(to)
        : withTiming(to, { duration: durations.fast, easing: easings.standard }),
    );

  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...rest}
      onPressIn={(e) => {
        animateTo(1);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        animateTo(0);
        onPressOut?.(e);
      }}
      style={[style, animated]}
    />
  );
}

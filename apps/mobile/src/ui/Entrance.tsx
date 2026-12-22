import type { PropsWithChildren } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  ReduceMotion,
  useReducedMotion,
} from 'react-native-reanimated';
import { durations, easings } from '@/src/theme';

type Props = PropsWithChildren<{
  /** Position in the stagger. */
  index: number;
  /** False once the screen has loaded, so scrolling back never replays it. */
  enabled?: boolean;
  style?: StyleProp<ViewStyle>;
}>;

/** Fades and rises into place, each item slightly after the one before. */
export function Entrance({ index, enabled = true, style, children }: Props) {
  const reduced = useReducedMotion();
  const entering = reduced
    ? FadeIn.duration(durations.reduced).reduceMotion(ReduceMotion.Never)
    : FadeInDown.duration(durations.base)
        .easing(easings.standard)
        .delay(index * durations.stagger);
  return (
    <Animated.View entering={enabled ? entering : undefined} style={style}>
      {children}
    </Animated.View>
  );
}

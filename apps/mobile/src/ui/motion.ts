import { ReduceMotion, withTiming } from 'react-native-reanimated';
import { durations, easings } from '@/src/theme';

/**
 * The 150 ms fade used instead of morphs and staggers when the phone asks for reduced motion.
 * Reanimated skips every animation in that mode, so this one has to opt back in.
 */
export function reducedFade(to: number) {
  'worklet';
  return withTiming(to, {
    duration: durations.reduced,
    easing: easings.standard,
    reduceMotion: ReduceMotion.Never,
  });
}

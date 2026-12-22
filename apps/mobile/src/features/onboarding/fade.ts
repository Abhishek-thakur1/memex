import { useDerivedValue, type DerivedValue, type SharedValue } from 'react-native-reanimated';

/**
 * How visible a scene's text and overlays are: 1 when it has settled, 0 just over half a scene
 * away.
 *
 * Styles read this instead of `progress`. A style with a `transform` is sent to the native view
 * every time it runs, changed or not, so on this screen each one depends only on numbers that
 * stand still while it is hidden or at rest. That is most of the frame budget on a slower phone.
 */
export function useFade(progress: SharedValue<number>, scene: number): DerivedValue<number> {
  return useDerivedValue(() => Math.max(0, 1 - Math.abs(progress.get() - scene) * 1.8));
}

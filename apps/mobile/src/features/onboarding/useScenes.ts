import { useEffect } from 'react';
import { usePanGesture } from 'react-native-gesture-handler';
import {
  cancelAnimation,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { durations, easings, space } from '@/theme';
import { LAST_SCENE } from './geometry';

/** Dragging the full height of the screen moves this many scenes. */
const DRAG_SCENES = 2.2;
/** px/s. A faster flick always moves on by a scene. */
const FLICK = 500;

export type Scenes = {
  /** 0 to 4: the one value that everything on the screen follows. */
  progress: SharedValue<number>;
  pan: ReturnType<typeof usePanGesture>;
  next: () => void;
  back: () => void;
};

export function useScenes(screenHeight: number): Scenes {
  const progress = useSharedValue(0);
  /** The scene we're on or heading to, so quick taps on Next add up. */
  const target = useSharedValue(0);
  const dragFrom = useSharedValue(0);
  const dragging = useSharedValue(false);

  const goTo = (scene: number) => {
    'worklet';
    const to = Math.min(Math.max(scene, 0), LAST_SCENE);
    target.set(to);
    progress.set(withTiming(to, { duration: durations.scene, easing: easings.scene }));
  };

  const pan = usePanGesture({
    activeOffsetY: [-space[8], space[8]],
    onActivate: (e) => {
      'worklet';
      cancelAnimation(progress);
      dragging.set(true);
      // Measured from here, so the first 8 px don't make the picture jump.
      dragFrom.set(progress.get() + (e.translationY / screenHeight) * DRAG_SCENES);
    },
    onUpdate: (e) => {
      'worklet';
      const p = dragFrom.get() - (e.translationY / screenHeight) * DRAG_SCENES;
      progress.set(Math.min(Math.max(p, 0), LAST_SCENE));
    },
    onDeactivate: (e) => {
      'worklet';
      dragging.set(false);
      const p = progress.get();
      if (e.velocityY < -FLICK) goTo(Math.floor(p) + 1);
      else if (e.velocityY > FLICK) goTo(Math.ceil(p) - 1);
      else goTo(Math.round(p));
    },
    onFinalize: () => {
      'worklet';
      // Interrupted, by a notification shade for example: don't stay stuck between scenes.
      if (!dragging.get()) return;
      dragging.set(false);
      goTo(Math.round(progress.get()));
    },
  });

  useEffect(() => () => cancelAnimation(progress), [progress]);

  return {
    progress,
    pan,
    next: () => goTo(target.get() + 1),
    back: () => goTo(target.get() - 1),
  };
}

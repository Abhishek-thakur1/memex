import { useEffect } from 'react';
import { usePanGesture } from 'react-native-gesture-handler';
import {
  cancelAnimation,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { durations, easings, space } from '@/theme';
import { haptics } from '@/ui';
import type { Plays } from './coin';
import { LAST_SCENE } from './geometry';

/** Dragging the full height of the screen moves this many scenes. */
const DRAG_SCENES = 2.2;
/** px/s. A faster flick always moves on by a scene. */
const FLICK = 500;

type Ease = (typeof easings)[keyof typeof easings];

export type Scenes = {
  /** 0 to 4: the one value that everything on the screen follows. */
  progress: SharedValue<number>;
  /** Each scene's own animation. Runs once the scene settles. */
  plays: { [K in keyof Plays]: SharedValue<number> };
  pan: ReturnType<typeof usePanGesture>;
  next: () => void;
  back: () => void;
};

export function useScenes(screenHeight: number): Scenes {
  const progress = useSharedValue(0);
  /** The scene we're on or heading to, so quick taps on Next add up. */
  const target = useSharedValue(0);
  const ring = useSharedValue(0);
  const climb = useSharedValue(0);
  const hops = useSharedValue(0);
  const dragFrom = useSharedValue(0);
  const dragging = useSharedValue(false);

  /** Plays the scene's animation if it hasn't run yet, and rewinds the scenes we've left. */
  const settle = (scene: number) => {
    'worklet';
    const play = (value: SharedValue<number>, at: number, duration: number, easing: Ease) => {
      'worklet';
      if (at !== scene) value.set(0);
      else if (value.get() === 0) {
        value.set(withTiming(1, { duration, easing }));
      }
    };
    play(ring, 0, durations.ring, easings.out);
    play(climb, 2, durations.climb, easings.out);
    play(hops, 3, durations.hops, easings.linear);
  };

  const goTo = (scene: number) => {
    'worklet';
    const to = Math.min(Math.max(scene, 0), LAST_SCENE);
    target.set(to);
    progress.set(
      withTiming(to, { duration: durations.scene, easing: easings.scene }, (finished) => {
        'worklet';
        if (!finished) return;
        settle(to);
        scheduleOnRN(haptics.selection);
      }),
    );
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

  useEffect(() => {
    // The first scene has no swipe to settle after. Give the screen a moment to appear.
    ring.set(
      withDelay(durations.base, withTiming(1, { duration: durations.ring, easing: easings.out })),
    );
    return () => {
      [progress, ring, climb, hops].forEach((value) => cancelAnimation(value));
    };
  }, [progress, ring, climb, hops]);

  return {
    progress,
    plays: { ring, climb, hops },
    pan,
    next: () => goTo(target.get() + 1),
    back: () => goTo(target.get() - 1),
  };
}

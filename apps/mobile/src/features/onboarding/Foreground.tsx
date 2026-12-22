import { useState } from 'react';
import { router } from 'expo-router';
import { useAnimatedReaction, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Controls } from './Controls';

type Props = { progress: SharedValue<number>; next: () => void; back: () => void };

/**
 * The parts that React needs to know the scene for. Kept apart from the picture, so that the one
 * render per scene change never touches the animated parts.
 */
export function Foreground({ progress, next, back }: Props) {
  const [scene, setScene] = useState(0);
  useAnimatedReaction(
    () => Math.round(progress.get()),
    (now, before) => {
      if (before !== null && now !== before) scheduleOnRN(setScene, now);
    },
  );
  const finish = () => router.replace('/sign-in');

  return <Controls progress={progress} scene={scene} next={next} back={back} finish={finish} />;
}

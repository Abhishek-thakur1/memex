import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Controls } from './Controls';
import type { Frame } from './geometry';
import { SCENE_COPY } from './scenes';
import { SceneText } from './SceneText';
import { markOnboardingSeen } from './seen';

type Props = {
  progress: SharedValue<number>;
  frame: Frame;
  /** Fades the text with reduced motion. */
  veil: SharedValue<number>;
  next: () => void;
  back: () => void;
};

/**
 * The parts that React needs to know the scene for. Kept apart from the picture, so that the one
 * render per scene change never touches the animated parts.
 */
export function Foreground({ progress, frame, veil, next, back }: Props) {
  const [scene, setScene] = useState(0);
  useAnimatedReaction(
    () => Math.round(progress.get()),
    (now, before) => {
      if (before !== null && now !== before) scheduleOnRN(setScene, now);
    },
  );
  const text = useAnimatedStyle(() => ({ opacity: veil.get() }));
  const finish = () => {
    markOnboardingSeen();
    router.replace('/sign-in');
  };

  return (
    <>
      {/* The picture, for screen readers. Announced again as each scene arrives. */}
      <View
        accessible
        accessibilityLabel={`Step ${scene + 1} of ${SCENE_COPY.length}. ${SCENE_COPY[scene]?.picture}`}
        accessibilityLiveRegion="polite"
        pointerEvents="none"
        style={[styles.picture, { height: frame.textTop }]}
      />
      <Animated.View style={[StyleSheet.absoluteFill, text]} pointerEvents="none">
        <SceneText progress={progress} scene={scene} top={frame.textTop} widthScale={frame.x} />
      </Animated.View>
      <Controls progress={progress} scene={scene} next={next} back={back} finish={finish} />
    </>
  );
}

const styles = StyleSheet.create({
  picture: { position: 'absolute', left: 0, right: 0, top: 0 },
});

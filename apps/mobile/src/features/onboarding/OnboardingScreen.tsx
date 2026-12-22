import { useMemo } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useDerivedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { sceneInks } from '@/theme';
import { coinAt } from './coin';
import { Foreground } from './Foreground';
import { fitFrame, lineAt, linesFor } from './geometry';
import { Friends, Milestones, Overlays, PriceChips, RingCounter, RocketPill } from './overlays';
import { Stage } from './Stage';
import { useScenes } from './useScenes';

export function OnboardingScreen() {
  const { width, height } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const { frame, lines, stairs } = useMemo(() => {
    const fitted = fitFrame(width, height, bottom);
    const all = linesFor(fitted);
    return { frame: fitted, lines: all, stairs: all[3] ?? [] };
  }, [width, height, bottom]);

  const { progress, tint, veil, plays, pan, next, back } = useScenes(height);
  const { ring, climb, hops } = plays;
  const line = useDerivedValue(() => lineAt(lines, progress.get()));
  const coin = useDerivedValue(() =>
    coinAt(
      line.get(),
      stairs,
      progress.get(),
      { ring: ring.get(), climb: climb.get(), hops: hops.get() },
      frame,
    ),
  );

  const background = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(tint.get(), [0, 1, 2, 3, 4], sceneInks),
  }));
  const scenes = useAnimatedStyle(() => ({ opacity: veil.get() }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.screen, background]}>
        <Animated.View style={[StyleSheet.absoluteFill, scenes]} pointerEvents="none">
          <Stage progress={progress} textTop={frame.textTop} line={line} coin={coin} />
          <Overlays>
            <RingCounter progress={progress} ring={ring} frame={frame} />
            <PriceChips progress={progress} frame={frame} />
            <RocketPill progress={progress} climb={climb} coin={coin} frame={frame} />
            <Milestones progress={progress} hops={hops} frame={frame} />
            <Friends progress={progress} line={line} />
          </Overlays>
        </Animated.View>
        <Foreground progress={progress} frame={frame} veil={veil} next={next} back={back} />
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1 } });

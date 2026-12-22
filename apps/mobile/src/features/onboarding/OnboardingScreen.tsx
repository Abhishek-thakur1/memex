import { useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { useDerivedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme';
import { coinAt } from './coin';
import { Foreground } from './Foreground';
import { fitFrame, lineAt, linesFor } from './geometry';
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

  const { progress, pan, next, back } = useScenes(height);
  const line = useDerivedValue(() => lineAt(lines, progress.get()));
  const coin = useDerivedValue(() =>
    coinAt(line.get(), stairs, progress.get(), { ring: 0, climb: 0, hops: 0 }, frame),
  );

  return (
    <GestureDetector gesture={pan}>
      <View style={styles.screen}>
        <Stage line={line} coin={coin} />
        <Foreground progress={progress} next={next} back={back} />
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: colors.ink } });

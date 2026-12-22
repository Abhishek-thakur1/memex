import { useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme';
import { coinAt } from './coin';
import { fitFrame, lineAt, linesFor } from './geometry';
import { Stage } from './Stage';

export function OnboardingScreen() {
  const { width, height } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const { frame, lines, stairs } = useMemo(() => {
    const fitted = fitFrame(width, height, bottom);
    const all = linesFor(fitted);
    return { frame: fitted, lines: all, stairs: all[3] ?? [] };
  }, [width, height, bottom]);

  const progress = useSharedValue(0);
  const line = useDerivedValue(() => lineAt(lines, progress.get()));
  const coin = useDerivedValue(() =>
    coinAt(line.get(), stairs, progress.get(), { ring: 0, climb: 0, hops: 0 }, frame),
  );

  return (
    <View style={styles.screen}>
      <Stage line={line} coin={coin} />
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: colors.ink } });

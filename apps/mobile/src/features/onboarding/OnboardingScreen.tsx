import { useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme';
import { fitFrame, lineAt, linesFor } from './geometry';
import { Stage } from './Stage';

export function OnboardingScreen() {
  const { width, height } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const lines = useMemo(() => linesFor(fitFrame(width, height, bottom)), [width, height, bottom]);

  /** 0 to 4: the one value that everything on this screen follows. */
  const progress = useSharedValue(0);
  const line = useDerivedValue(() => lineAt(lines, progress.get()));

  return (
    <View style={styles.screen}>
      <Stage line={line} />
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: colors.ink } });

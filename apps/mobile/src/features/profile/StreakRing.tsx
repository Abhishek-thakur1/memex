import type { PropsWithChildren } from 'react';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Canvas, Path, Skia } from '@shopify/react-native-skia';
import { useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { colors, durations, easings, sizes, space } from '@/theme';

const STROKE = space[4];
const SIZE = sizes.avatarLarge + 4 * STROKE;
const inset = STROKE / 2;
const circle = Skia.PathBuilder.Make()
  .addArc(Skia.XYWHRect(inset, inset, SIZE - STROKE, SIZE - STROKE), -90, 359.9)
  .detach();

type Props = PropsWithChildren<{ value: number; label: string }>;

/** A ring around the avatar that fills towards the streak goal. */
export function StreakRing({ value, label, children }: Props) {
  const reduced = useReducedMotion();
  const end = useSharedValue(reduced ? value : 0);
  useEffect(() => {
    end.set(
      reduced ? value : withTiming(value, { duration: durations.hero, easing: easings.standard }),
    );
  }, [value, reduced, end]);
  return (
    <View style={styles.box} accessible accessibilityLabel={label}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Path path={circle} style="stroke" strokeWidth={STROKE} color={colors.line} />
        <Path
          path={circle}
          style="stroke"
          strokeWidth={STROKE}
          strokeCap="round"
          color={colors.accent}
          start={0}
          end={end}
        />
      </Canvas>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
});

import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Canvas, Circle, Group, Path, Skia } from '@shopify/react-native-skia';
import {
  Easing,
  interpolate,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { colors, durations, sizes, space } from '@/theme';
import { reducedFade } from '@/ui/motion';

const R = sizes.checkCircle / 2;
const SIZE = sizes.checkCircle * 2.2;
const C = SIZE / 2;
const DOTS = 8;
const back = Easing.out(Easing.back(1.6));

const check = Skia.PathBuilder.Make()
  .moveTo(C - R * 0.32, C + R * 0.02)
  .lineTo(C - R * 0.08, C + R * 0.26)
  .lineTo(C + R * 0.34, C - R * 0.24)
  .detach();

/** One part of the timeline, 0 to 1 between two moments of the whole. */
function part(t: number, from: number, to: number) {
  'worklet';
  return Math.min(Math.max((t - from) / (to - from), 0), 1);
}

function Dot({ t, index, color }: { t: SharedValue<number>; index: number; color: string }) {
  const angle = (index / DOTS) * 2 * Math.PI + Math.PI / DOTS;
  const reach = useDerivedValue(() => R + Easing.out(Easing.cubic)(part(t.get(), 0.25, 1)) * R);
  const cx = useDerivedValue(() => C + Math.cos(angle) * reach.get());
  const cy = useDerivedValue(() => C + Math.sin(angle) * reach.get());
  const opacity = useDerivedValue(() => {
    const p = part(t.get(), 0.25, 1);
    return p === 0 ? 0 : 1 - p;
  });
  return <Circle cx={cx} cy={cy} r={space[4]} color={color} opacity={opacity} />;
}

/** The moment after a trade: a check pops in, a ring spreads, eight dots burst. Plays once. */
export function Celebration({ color }: { color: string }) {
  const reduced = useReducedMotion();
  const t = useSharedValue(reduced ? 1 : 0);
  const alpha = useSharedValue(reduced ? 0 : 1);

  useEffect(() => {
    if (reduced) alpha.set(reducedFade(1));
    else t.set(withTiming(1, { duration: durations.celebrate, easing: Easing.linear }));
  }, [reduced, alpha, t]);

  const disc = useDerivedValue(() => R * back(part(t.get(), 0, 0.5)));
  const ring = useDerivedValue(() => R + part(t.get(), 0.2, 0.9) * R * 0.9);
  const ringAlpha = useDerivedValue(() =>
    interpolate(part(t.get(), 0.2, 0.9), [0, 0.1, 1], [0, 0.6, 0]),
  );
  const drawn = useDerivedValue(() => part(t.get(), 0.45, 0.85));

  return (
    <View style={styles.box} pointerEvents="none" importantForAccessibility="no-hide-descendants">
      <Canvas style={styles.canvas}>
        <Group opacity={alpha}>
          <Circle
            cx={C}
            cy={C}
            r={ring}
            color={color}
            opacity={ringAlpha}
            style="stroke"
            strokeWidth={sizes.stroke}
          />
          {Array.from({ length: DOTS }, (_, i) => (
            <Dot key={i} t={t} index={i} color={i % 2 ? colors.accent : color} />
          ))}
          <Circle cx={C} cy={C} r={disc} color={color} />
          <Path
            path={check}
            style="stroke"
            strokeWidth={space[4] + sizes.hairline}
            strokeCap="round"
            strokeJoin="round"
            color={colors.ink}
            start={0}
            end={drawn}
          />
        </Group>
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  // The burst needs room to spread, without pushing the text down.
  box: { alignSelf: 'center', height: sizes.checkCircle + space[40], justifyContent: 'center' },
  canvas: { width: SIZE, height: SIZE },
});

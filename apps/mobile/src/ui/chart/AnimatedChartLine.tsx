import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Canvas,
  Circle,
  DashPathEffect,
  Group,
  interpolateColors,
  Line,
  Path,
  Skia,
  vec,
  type SkPath,
  type SkSize,
} from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import {
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import { colors, durations, easings, opacities, sizes, space } from '@/src/theme';
import { haptics } from '../haptics';
import { reducedFade } from '../motion';
import { mix, toShape, valueAt } from './series';

export type AnimatedChartLineProps = {
  /** Oldest first. Pass a new array to morph to it; keep the same array between renders. */
  data: readonly number[];
  /** Gain or loss colour. Defaults to whether the series ends at or above where it started. */
  up?: boolean;
  height?: number;
  accessibilityLabel: string;
  /** Called when the finger reaches another point, and with the latest value on release. */
  onScrub?: (value: number, index: number) => void;
  onScrubEnd?: () => void;
};

/** Room above and below the line, so the stroke and the dot aren't cut off. */
const INSET = space[12];
const morph = { duration: durations.hero, easing: easings.morph };

function trace(points: readonly number[], { width, height }: SkSize, closed: boolean): SkPath {
  'worklet';
  const path = Skia.PathBuilder.Make();
  points.forEach((v, i) => {
    const x = (i / (points.length - 1)) * width;
    const y = INSET + (1 - v) * (height - 2 * INSET);
    if (i === 0) path.moveTo(x, y);
    else path.lineTo(x, y);
  });
  if (closed) path.lineTo(width, height).lineTo(0, height).close();
  return path.detach();
}

/**
 * Draws itself in, morphs when `data` changes, and can be dragged sideways to scrub.
 * Every frame is computed on the UI thread. React hears only about new points, through onScrub.
 */
export function AnimatedChartLine({
  data,
  up = (data.at(-1) ?? 0) >= (data[0] ?? 0),
  height = sizes.chart,
  accessibilityLabel,
  onScrub,
  onScrubEnd,
}: AnimatedChartLineProps) {
  const reduced = useReducedMotion();
  const size = useSharedValue({ width: 0, height: 0 });

  const from = useSharedValue(toShape(data));
  const to = useSharedValue(toShape(data));
  const progress = useSharedValue(1); // from → to
  const gain = useSharedValue(up ? 1 : 0); // loss → gain colour
  const drawn = useSharedValue(reduced ? 1 : 0); // how much of the line is visible
  const alpha = useSharedValue(reduced ? 0 : 1); // only fades under reduced motion

  const touching = useSharedValue(false);
  const cursor = useSharedValue(0); // finger position, 0..1
  const cursorAlpha = useSharedValue(0);
  const lastIndex = useSharedValue(-1);

  useEffect(() => {
    if (reduced) alpha.set(reducedFade(1));
    else drawn.set(withTiming(1, morph));
  }, [reduced, alpha, drawn]);

  const previous = useRef(data);
  useEffect(() => {
    if (previous.current === data) return;
    previous.current = data;
    const next = toShape(data);
    scheduleOnUI(() => {
      'worklet';
      // Start from whatever is on screen, so changing range mid-morph never jumps.
      from.set(mix(from.get(), to.get(), progress.get()));
      to.set(next);
      if (reduced) {
        progress.set(1);
        alpha.set(0);
        alpha.set(reducedFade(1));
      } else {
        progress.set(0);
        progress.set(withTiming(1, morph));
      }
    });
  }, [data, reduced, from, to, progress, alpha]);

  useEffect(() => {
    gain.set(reduced ? (up ? 1 : 0) : withTiming(up ? 1 : 0, morph));
  }, [up, reduced, gain]);

  const shape = useDerivedValue(() => mix(from.get(), to.get(), progress.get()));

  // These read the shared values directly: Reanimated only tracks values it can see in the
  // derived function itself, not ones hidden inside a helper's closure.
  const line = useDerivedValue(() => trace(shape.get(), size.get(), false));
  const area = useDerivedValue(() => trace(shape.get(), size.get(), true));

  const color = useDerivedValue(() =>
    interpolateColors(gain.get(), [0, 1], [colors.loss, colors.gain]),
  );
  const areaAlpha = useDerivedValue(() => drawn.get() * opacities.chartArea);
  const cursorX = useDerivedValue(() => cursor.get() * size.get().width);
  const cursorY = useDerivedValue(
    () => INSET + (1 - valueAt(shape.get(), cursor.get())) * (size.get().height - 2 * INSET),
  );
  const guideTop = useDerivedValue(() => vec(cursorX.get(), 0));
  const guideBottom = useDerivedValue(() => vec(cursorX.get(), size.get().height));

  const report = (index: number) => {
    const value = data[index];
    if (value === undefined) return;
    haptics.tick();
    onScrub?.(value, index);
  };
  const release = () => {
    const value = data.at(-1);
    if (value !== undefined) onScrub?.(value, data.length - 1);
    onScrubEnd?.();
  };

  const count = data.length;
  const moveTo = (x: number) => {
    'worklet';
    const { width } = size.get();
    if (width === 0 || count === 0) return;
    const p = Math.min(Math.max(x / width, 0), 1);
    cursor.set(p);
    const index = Math.round(p * (count - 1));
    if (index === lastIndex.get()) return;
    lastIndex.set(index);
    scheduleOnRN(report, index);
  };

  const pan = usePanGesture({
    // Sideways drags scrub. Anything vertical is left to the page's own scrolling.
    activeOffsetX: [-space[8], space[8]],
    failOffsetY: [-space[12], space[12]],
    onActivate: (e) => {
      'worklet';
      touching.set(true);
      cursorAlpha.set(reducedFade(1));
      moveTo(e.x);
    },
    onUpdate: (e) => {
      'worklet';
      moveTo(e.x);
    },
    onFinalize: () => {
      'worklet';
      if (!touching.get()) return;
      touching.set(false);
      lastIndex.set(-1);
      cursorAlpha.set(reducedFade(0));
      scheduleOnRN(release);
    },
  });

  return (
    <GestureDetector gesture={pan}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel}
        style={{ height }}
      >
        <Canvas style={styles.canvas} onSize={size}>
          <Group opacity={alpha}>
            <Path path={area} color={color} opacity={areaAlpha} />
            <Path
              path={line}
              color={color}
              style="stroke"
              strokeWidth={sizes.stroke}
              strokeJoin="round"
              strokeCap="round"
              start={0}
              end={drawn}
            />
          </Group>
          <Group opacity={cursorAlpha}>
            <Line
              p1={guideTop}
              p2={guideBottom}
              color={colors.text3}
              style="stroke"
              strokeWidth={sizes.hairline}
            >
              <DashPathEffect intervals={[space[4], space[4]]} />
            </Line>
            <Circle cx={cursorX} cy={cursorY} r={sizes.dot} color={colors.ink} />
            <Circle cx={cursorX} cy={cursorY} r={sizes.dot - sizes.stroke} color={color} />
          </Group>
        </Canvas>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({ canvas: { flex: 1 } });

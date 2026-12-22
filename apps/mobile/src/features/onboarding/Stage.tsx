import { StyleSheet } from 'react-native';
import { Canvas, Oval, Path, Skia, type SkPath } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { colors, sizes } from '@/theme';
import type { coinAt } from './coin';

function toPath(line: readonly number[]): SkPath {
  'worklet';
  const path = Skia.PathBuilder.Make();
  path.moveTo(line[0] ?? 0, line[1] ?? 0);
  for (let i = 2; i < line.length; i += 2) path.lineTo(line[i] ?? 0, line[i + 1] ?? 0);
  return path.detach();
}

type Props = { line: SharedValue<number[]>; coin: SharedValue<ReturnType<typeof coinAt>> };

/** Everything drawn with Skia, on one full-screen canvas. */
export function Stage({ line, coin }: Props) {
  const path = useDerivedValue(() => toPath(line.get()));
  const oval = useDerivedValue(() => {
    const { x, y, squash } = coin.get();
    const rx = sizes.coin * (1 + squash);
    const ry = sizes.coin * (1 - squash);
    // Squashes down onto the step, not towards its own middle.
    return Skia.XYWHRect(x - rx, y + sizes.coin - 2 * ry, 2 * rx, 2 * ry);
  });
  return (
    <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
      <Path
        path={path}
        color={colors.text}
        style="stroke"
        strokeWidth={sizes.signatureLine}
        strokeCap="round"
        strokeJoin="round"
      />
      <Oval rect={oval} color={colors.accent} />
    </Canvas>
  );
}

import { StyleSheet } from 'react-native';
import { Canvas, Path, Skia, type SkPath } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { colors, sizes } from '@/theme';

function toPath(line: readonly number[]): SkPath {
  'worklet';
  const path = Skia.PathBuilder.Make();
  path.moveTo(line[0] ?? 0, line[1] ?? 0);
  for (let i = 2; i < line.length; i += 2) path.lineTo(line[i] ?? 0, line[i + 1] ?? 0);
  return path.detach();
}

type Props = { line: SharedValue<number[]> };

/** Everything drawn with Skia, on one full-screen canvas. */
export function Stage({ line }: Props) {
  const path = useDerivedValue(() => toPath(line.get()));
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
    </Canvas>
  );
}

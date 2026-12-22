import { StyleSheet, useWindowDimensions } from 'react-native';
import { Canvas, Oval, Path, RoundedRect, Skia, type SkPath } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { colors, opacities, sizes } from '@/theme';
import type { coinAt } from './coin';

function toPath(line: readonly number[]): SkPath {
  'worklet';
  const path = Skia.PathBuilder.Make();
  path.moveTo(line[0] ?? 0, line[1] ?? 0);
  for (let i = 2; i < line.length; i += 2) path.lineTo(line[i] ?? 0, line[i + 1] ?? 0);
  return path.detach();
}

// Progress rail: a dash per scene. The active one is longer and white.
const SCENES = [0, 1, 2, 3, 4];
const DASH = 8;
const DASH_ACTIVE = 24;
const DASH_GAP = 6;
const RAIL_RIGHT = 14;
const RAIL_BELOW_TEXT_TOP = 96;

type Props = {
  progress: SharedValue<number>;
  textTop: number;
  line: SharedValue<number[]>;
  coin: SharedValue<ReturnType<typeof coinAt>>;
};

/** Everything drawn with Skia, on one full-screen canvas. */
export function Stage({ progress, textTop, line, coin }: Props) {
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
      {SCENES.map((scene) => (
        <Dash key={scene} scene={scene} progress={progress} top={textTop + RAIL_BELOW_TEXT_TOP} />
      ))}
    </Canvas>
  );
}

function Dash({
  scene,
  progress,
  top,
}: {
  scene: number;
  progress: SharedValue<number>;
  top: number;
}) {
  const { width } = useWindowDimensions();
  const y = useDerivedValue(() => {
    // Longer dashes above push this one down.
    let offset = 0;
    for (let i = 0; i < scene; i++) {
      const on = Math.max(0, 1 - Math.abs(progress.get() - i));
      offset += DASH + (DASH_ACTIVE - DASH) * on + DASH_GAP;
    }
    return top + offset;
  });
  const on = useDerivedValue(() => Math.max(0, 1 - Math.abs(progress.get() - scene)));
  const height = useDerivedValue(() => DASH + (DASH_ACTIVE - DASH) * on.get());
  const opacity = useDerivedValue(() => opacities.railDash + (1 - opacities.railDash) * on.get());
  return (
    <RoundedRect
      x={width - RAIL_RIGHT - sizes.signatureLine}
      y={y}
      width={sizes.signatureLine}
      height={height}
      r={sizes.signatureLine / 2}
      color={colors.text}
      opacity={opacity}
    />
  );
}

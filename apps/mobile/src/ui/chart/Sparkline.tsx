import { useMemo } from 'react';
import { View } from 'react-native';
import { Canvas, Path, Skia } from '@shopify/react-native-skia';
import { colors, sizes } from '@/theme';

/** A tiny still chart for rows. Decorative: the row's label says the same in words. */
export function Sparkline({ data, up }: { data: readonly number[]; up: boolean }) {
  const path = useMemo(() => {
    const low = Math.min(...data);
    const span = Math.max(...data) - low || 1;
    const builder = Skia.PathBuilder.Make();
    const room = sizes.spark - 2 * sizes.stroke;
    data.forEach((v, i) => {
      const x = (i / Math.max(data.length - 1, 1)) * sizes.sparkWidth;
      const y = sizes.stroke + (1 - (v - low) / span) * room;
      if (i === 0) builder.moveTo(x, y);
      else builder.lineTo(x, y);
    });
    return builder.detach();
  }, [data]);
  return (
    <View importantForAccessibility="no-hide-descendants" pointerEvents="none">
      <Canvas style={{ width: sizes.sparkWidth, height: sizes.spark }}>
        <Path
          path={path}
          style="stroke"
          strokeWidth={sizes.stroke}
          strokeJoin="round"
          strokeCap="round"
          color={up ? colors.gain : colors.loss}
        />
      </Canvas>
    </View>
  );
}

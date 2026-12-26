import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { colors, durations, easings, radii, sizes, space } from '@/theme';
import { haptics } from './haptics';
import { PressableScale } from './PressableScale';
import { Label } from './Text';

type Props<K extends string> = {
  options: readonly { key: K; label: string }[];
  value: K;
  onChange: (key: K) => void;
};

/** Full-width tabs with a thumb that slides to the chosen one. */
export function Segments<K extends string>({ options, value, onChange }: Props<K>) {
  const reduced = useReducedMotion();
  const index = options.findIndex((o) => o.key === value);
  const at = useSharedValue(index);
  const [width, setWidth] = useState(0);
  const step = width / options.length;

  useEffect(() => {
    at.set(
      reduced ? index : withTiming(index, { duration: durations.base, easing: easings.standard }),
    );
  }, [index, reduced, at]);
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: at.get() * step }] }));

  return (
    <View style={styles.track}>
      <View
        style={styles.inner}
        accessibilityRole="tablist"
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      >
        <Animated.View style={[styles.thumb, { width: step }, thumb]} />
        {options.map((o) => (
          <PressableScale
            key={o.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: o.key === value }}
            style={styles.option}
            onPress={() => {
              if (o.key === value) return;
              haptics.selection();
              onChange(o.key);
            }}
          >
            <Label color={o.key === value ? 'text' : 'text3'}>{o.label}</Label>
          </PressableScale>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { padding: space[4], borderRadius: radii.button, backgroundColor: colors.surface },
  inner: { flexDirection: 'row', height: sizes.touch },
  thumb: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    borderRadius: radii.chip,
    backgroundColor: colors.line,
  },
  option: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});

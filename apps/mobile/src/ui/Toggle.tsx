import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { colors, durations, easings, fonts, radii, sizes, space } from '@/theme';
import { haptics } from './haptics';
import { reducedFade } from './motion';
import { PressableScale } from './PressableScale';
import { Body, Caption } from './Text';

type Props = {
  label: string;
  note?: string;
  value: boolean;
  onChange: (value: boolean) => void;
};

/** A setting with its switch. The whole row is the button. */
export function ToggleRow({ label, note, value, onChange }: Props) {
  const reduced = useReducedMotion();
  const on = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    const to = value ? 1 : 0;
    on.set(
      reduced
        ? reducedFade(to)
        : withTiming(to, { duration: durations.fast, easing: easings.standard }),
    );
  }, [value, reduced, on]);

  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(on.get(), [0, 1], [colors.track, colors.accent]),
  }));
  const knob = useAnimatedStyle(() => ({
    transform: [{ translateX: on.get() * (sizes.toggleWidth - sizes.toggle) }],
  }));

  return (
    <PressableScale
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={note}
      accessibilityState={{ checked: value }}
      style={styles.row}
      onPress={() => {
        haptics.selection();
        onChange(!value);
      }}
    >
      <View style={styles.text}>
        <Body style={styles.label}>{label}</Body>
        {note !== undefined && <Caption>{note}</Caption>}
      </View>
      <Animated.View style={[styles.track, track]}>
        <Animated.View style={[styles.knob, knob]} />
      </Animated.View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: sizes.field,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    paddingVertical: space[8],
  },
  text: { flex: 1 },
  label: { fontFamily: fonts.semibold },
  track: { width: sizes.toggleWidth, height: sizes.toggle, borderRadius: radii.pill },
  knob: {
    width: sizes.toggle - 2 * space[4],
    height: sizes.toggle - 2 * space[4],
    margin: space[4],
    borderRadius: radii.pill,
    backgroundColor: colors.text,
  },
});

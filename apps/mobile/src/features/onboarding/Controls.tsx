import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, radii, sizes, space } from '@/theme';
import { Body, Button, haptics, Icon, Label, PressableScale } from '@/ui';
import { LAST_SCENE } from './geometry';

type Props = {
  progress: SharedValue<number>;
  /** The nearest scene. Decides which buttons can be pressed. */
  scene: number;
  next: () => void;
  back: () => void;
  /** Leaves onboarding for sign-in. */
  finish: () => void;
};

export function Controls({ progress, scene, next, back, finish }: Props) {
  const { top, bottom } = useSafeAreaInsets();
  const onLast = scene === LAST_SCENE;

  const backStyle = useAnimatedStyle(() => ({ opacity: Math.min(progress.get(), 1) }));
  const nextStyle = useAnimatedStyle(() => ({
    opacity: Math.min(Math.max((LAST_SCENE - progress.get()) * 2 - 1, 0), 1),
  }));
  const endStyle = useAnimatedStyle(() => ({
    opacity: Math.min(Math.max(1 - (LAST_SCENE - progress.get()) * 2, 0), 1),
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Animated.View
        style={[styles.back, { top }, backStyle]}
        pointerEvents={scene > 0 ? 'auto' : 'none'}
        importantForAccessibility={scene > 0 ? 'auto' : 'no-hide-descendants'}
      >
        <PressableScale accessibilityLabel="Back" style={styles.touch} onPress={back}>
          <Icon name="back" size={space[24]} />
        </PressableScale>
      </Animated.View>
      <PressableScale
        accessibilityLabel="Skip"
        style={[styles.touch, styles.skip, { top }]}
        onPress={finish}
      >
        <Label color="text2">Skip</Label>
      </PressableScale>

      <Animated.View
        style={[styles.next, { bottom: bottom + space[24] }, nextStyle]}
        pointerEvents={onLast ? 'none' : 'auto'}
        importantForAccessibility={onLast ? 'no-hide-descendants' : 'auto'}
      >
        <PressableScale
          accessibilityLabel="Next"
          style={styles.nextPill}
          onPress={() => {
            haptics.confirm();
            next();
          }}
        >
          <Body style={styles.nextLabel}>Next</Body>
        </PressableScale>
      </Animated.View>

      <Animated.View
        style={[styles.end, { bottom: bottom + space[24] }, endStyle]}
        pointerEvents={onLast ? 'auto' : 'none'}
        importantForAccessibility={onLast ? 'auto' : 'no-hide-descendants'}
      >
        <Button label="Start with 10,000 coins" onPress={finish} />
        <Button label="I already have an account" variant="secondary" onPress={finish} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  touch: {
    minWidth: sizes.touch,
    height: sizes.touch,
    alignItems: 'center',
    justifyContent: 'center',
  },
  back: { position: 'absolute', left: space[12] },
  skip: { position: 'absolute', right: space[16], paddingHorizontal: space[8] },
  next: { position: 'absolute', left: space[24] },
  nextPill: {
    height: sizes.button,
    paddingHorizontal: space[24],
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.raised,
    borderWidth: sizes.hairline,
    borderColor: colors.line,
  },
  nextLabel: { fontFamily: fonts.semibold },
  end: { position: 'absolute', left: space[24], right: space[24], gap: space[12] },
});

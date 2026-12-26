import { createContext, use, useEffect, useState, type PropsWithChildren } from 'react';
import {
  BackHandler,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { colors, durations, easings, radii, sizes, space, springs } from '@/theme';
import { reducedFade } from './motion';

/** A quicker flick than this closes the sheet however far it was dragged. */
const FLICK = 800;
/** Extra sheet below the screen edge, so the spring's overshoot never shows a gap. */
const TAIL = space[40];

const CloseContext = createContext<() => void>(() => {});
/** Slides the surrounding sheet away. */
export const useCloseSheet = () => use(CloseContext);

type Props = PropsWithChildren<{
  label: string;
  /** Called after the sheet has left. Unmount it here: mounting it is what opens it. */
  onClosed: () => void;
}>;

/**
 * Springs up from the bottom over a dimmed page. Drag it down, tap outside or press back to
 * close. Place it last in a full-screen view.
 */
export function BottomSheet({ label, onClosed, children }: Props) {
  const reduced = useReducedMotion();
  const { height: screen } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const [closing, setClosing] = useState(false);
  const height = useSharedValue(screen);
  const y = useSharedValue(reduced ? 0 : screen);
  const alpha = useSharedValue(reduced ? 0 : 1);

  const close = () => {
    if (closing) return;
    setClosing(true);
    if (reduced) {
      alpha.set(reducedFade(0));
      setTimeout(onClosed, durations.reduced);
      return;
    }
    y.set(
      withTiming(
        height.get(),
        { duration: durations.base, easing: easings.standard },
        (finished) => {
          'worklet';
          if (finished) scheduleOnRN(onClosed);
        },
      ),
    );
  };

  useEffect(() => {
    if (reduced) alpha.set(reducedFade(1));
    else y.set(withSpring(0, springs.sheet));
  }, [reduced, alpha, y]);

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => back.remove();
  });

  const pan = usePanGesture({
    activeOffsetY: [-space[12], space[12]],
    onUpdate: (e) => {
      'worklet';
      if (reduced) return;
      // Follows the finger down. Upwards it only gives a little.
      y.set(e.translationY > 0 ? e.translationY : e.translationY / 8);
    },
    onDeactivate: (e) => {
      'worklet';
      if (e.translationY > height.get() / 3 || e.velocityY > FLICK) {
        scheduleOnRN(close);
      } else if (!reduced) {
        y.set(withSpring(0, springs.sheet));
      }
    },
  });

  const scrim = useAnimatedStyle(() => ({
    opacity: alpha.get() * Math.min(Math.max(1 - y.get() / height.get(), 0), 1),
  }));
  const sheet = useAnimatedStyle(() => ({
    opacity: alpha.get(),
    transform: [{ translateY: y.get() }],
  }));

  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      <Animated.View style={[StyleSheet.absoluteFill, styles.scrim, scrim]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          style={styles.fill}
          onPress={close}
        />
      </Animated.View>
      <KeyboardAvoidingView behavior="padding" style={styles.dock} pointerEvents="box-none">
        <GestureDetector gesture={pan}>
          <Animated.View
            accessibilityLabel={label}
            onLayout={(e) => height.set(e.nativeEvent.layout.height)}
            style={[styles.sheet, { paddingBottom: bottom + space[16] + TAIL }, sheet]}
          >
            <View style={styles.grabber} />
            <CloseContext value={close}>{children}</CloseContext>
          </Animated.View>
        </GestureDetector>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scrim: { backgroundColor: colors.scrim },
  dock: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    marginBottom: -TAIL,
    gap: space[16],
    paddingHorizontal: space[20],
    paddingTop: space[12],
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    backgroundColor: colors.surface,
  },
  grabber: {
    alignSelf: 'center',
    width: sizes.grabber,
    height: space[4],
    borderRadius: radii.pill,
    backgroundColor: colors.track,
  },
});

import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { colors, durations, easings, radii, sizes, space } from '@/theme';
import { haptics, Icon, Num, PressableScale } from '@/ui';

const POP = 1.25;

type Props = {
  liked: boolean;
  likes: number;
  onChange: (liked: boolean) => void;
  /** Icon above the count, without a border, for the swipe feed. */
  stacked?: boolean;
};

export function LikeButton({ liked, likes, onChange, stacked = false }: Props) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <PressableScale
      accessibilityLabel={`${liked ? 'Unlike' : 'Like'}, ${likes} likes`}
      accessibilityState={{ selected: liked }}
      style={stacked ? styles.stacked : styles.pill}
      onPress={() => {
        haptics.selection();
        if (!liked && !reduced) {
          const half = { duration: durations.base / 2, easing: easings.standard };
          scale.set(withSequence(withTiming(POP, half), withTiming(1, half)));
        }
        onChange(!liked);
      }}
    >
      <Animated.View style={pop}>
        <Icon
          name="like"
          color={liked ? 'loss' : stacked ? 'text' : 'text2'}
          size={stacked ? space[32] : sizes.icon}
        />
      </Animated.View>
      <Num color={liked ? 'loss' : 'text'}>{likes}</Num>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  pill: {
    minHeight: sizes.touch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    paddingHorizontal: space[12],
    borderRadius: radii.chip,
    borderWidth: sizes.hairline,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  stacked: { minWidth: sizes.button, alignItems: 'center', gap: space[4], padding: space[4] },
});

import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import type { Portfolio } from '@memex/shared';
import { coins } from '@/lib/format';
import { colors, durations, easings, fonts, radii, sizes, space } from '@/theme';
import { AnimatedNumber, Body, Caption, Card, Change, haptics, Icon, PressableScale } from '@/ui';

/** Coins on the left, memes on the right, with a gap between them. */
function AllocationBar({ memesShare }: { memesShare: number }) {
  const reduced = useReducedMotion();
  const share = useSharedValue(reduced ? memesShare : 0);
  useEffect(() => {
    share.set(
      reduced
        ? memesShare
        : withTiming(memesShare, { duration: durations.hero, easing: easings.standard }),
    );
  }, [memesShare, reduced, share]);
  const memes = useAnimatedStyle(() => ({ width: `${share.get() * 100}%` }));
  return (
    <View
      style={styles.bar}
      accessible
      accessibilityLabel={`${Math.round(memesShare * 100)}% in memes, the rest in coins`}
    >
      <View style={styles.coins} />
      <Animated.View style={[styles.memes, memes]} />
    </View>
  );
}

function Legend({ color, label, value }: { color: string; label: string; value: number }) {
  return (
    <View style={styles.legend}>
      <View style={[styles.key, { backgroundColor: color }]} />
      <Caption color="text2">
        {label} {coins(value)}
      </Caption>
    </View>
  );
}

export function WorthCard({ data }: { data: Portfolio }) {
  const { roastsLeft } = data;
  return (
    <Card style={styles.card}>
      <View>
        <Body color="text2">Net worth · sell value</Body>
        <View style={styles.total}>
          <View>
            <AnimatedNumber value={data.total} />
          </View>
          <Change value={data.dayChangePct} />
        </View>
      </View>
      <AllocationBar memesShare={data.memesShare} />
      <View style={styles.legends}>
        <Legend color={colors.track} label="Coins" value={data.coins} />
        <Legend color={colors.accent} label="Memes" value={data.memes} />
      </View>
      <PressableScale
        accessibilityLabel={`Roast my portfolio, ${roastsLeft} left today`}
        style={styles.roast}
        onPress={() => {
          haptics.confirm();
          router.push('/roast');
        }}
      >
        <Icon name="streak" color="accent" />
        <Body color="accent" style={styles.strong}>
          Roast my portfolio
        </Body>
        <Body color="text3">· {roastsLeft} left</Body>
      </PressableScale>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space[12], marginHorizontal: space[20], padding: space[20] },
  total: { flexDirection: 'row', alignItems: 'baseline', gap: space[12] },
  bar: { flexDirection: 'row', height: space[8] },
  coins: { flex: 1, borderRadius: radii.pill, backgroundColor: colors.track },
  memes: {
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
    borderLeftWidth: sizes.stroke,
    borderLeftColor: colors.surface,
  },
  legends: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: space[8] },
  key: { width: sizes.dot, height: sizes.dot, borderRadius: sizes.stroke },
  roast: {
    minHeight: sizes.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[8],
    borderRadius: radii.button,
    borderWidth: sizes.hairline,
    borderColor: colors.accent,
    backgroundColor: colors.accentTint,
  },
  strong: { fontFamily: fonts.semibold },
});

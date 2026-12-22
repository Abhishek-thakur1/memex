import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  type DerivedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { coins, pct } from '@/lib/format';
import { colors, durations, memeTiles, radii, sizes, space } from '@/theme';
import { AnimatedText, Caption, Icon, Label, Num, type IconName } from '@/ui';
import { HOPS_MS, landingTime, takeoffTime, type coinAt } from './coin';
import { useFade } from './fade';
import { pointAt, type Frame } from './geometry';

// Positions are in the 390 × 844 design frame, like the lines in geometry.ts. The text is part of
// the picture, so it ignores the system font size; the scene's text below doesn't.

const START_COINS = 10_000;
const COUNTER_Y = 248;

/** Scene 1: the counter in the middle of the ring. */
export function RingCounter({
  progress,
  ring,
  frame,
}: {
  progress: SharedValue<number>;
  ring: SharedValue<number>;
  frame: Frame;
}) {
  // Whole coins: drop the ".00".
  const text = useDerivedValue(() => coins(START_COINS * ring.get()).slice(0, -3));
  const visible = useFade(progress, 0);
  const style = useAnimatedStyle(() => ({ opacity: visible.get() }));
  // On short phones the ring shrinks, so its counter does too.
  const scale = Math.min(frame.y, 1);
  return (
    <Animated.View style={[styles.counterRow, { top: COUNTER_Y * frame.y }, style]}>
      <View style={[styles.counter, { transform: [{ translateY: '-50%' }, { scale }] }]}>
        <AnimatedText
          allowFontScaling={false}
          text={text}
          label="10,000"
          variant="counter"
          align="center"
        />
        <Caption allowFontScaling={false} color="text2">
          coins · yours, free
        </Caption>
      </View>
    </Animated.View>
  );
}

const CHIPS = [
  { name: 'Placement', change: 21.7, x: 22, y: 270, tile: memeTiles[2] },
  { name: 'Chai', change: 2.1, x: 150, y: 236, tile: memeTiles[4] },
  { name: 'Standup', change: -6.3, x: 250, y: 278, tile: memeTiles[5] },
] as const;
const HORIZON_Y = 330;
const CHIP_STAGGER = 0.15;

/** Scene 2: three memes trading above the horizon. */
export function PriceChips({ progress, frame }: { progress: SharedValue<number>; frame: Frame }) {
  return CHIPS.map((chip, i) => (
    <PriceChip key={chip.name} {...chip} index={i} progress={progress} frame={frame} />
  ));
}

function PriceChip({
  name,
  change,
  x,
  y,
  tile,
  index,
  progress,
  frame,
}: (typeof CHIPS)[number] & { index: number; progress: SharedValue<number>; frame: Frame }) {
  // Always the same height above the horizon, so a short phone doesn't push them into the coin.
  const place = {
    left: x * frame.x,
    top: HORIZON_Y * frame.y - (HORIZON_Y - y),
    transform: [{ scale: Math.min(frame.x, 1) }],
  };
  const visible = useFade(progress, 1);
  const late = index * CHIP_STAGGER;
  const style = useAnimatedStyle(() => ({
    opacity: Math.max(0, (visible.get() - late) / (1 - late)),
  }));
  return (
    <Animated.View style={[styles.chip, place, style]}>
      <View style={[styles.chipTile, { backgroundColor: tile }]} />
      <Caption allowFontScaling={false} color="text">
        {name}
      </Caption>
      <Num allowFontScaling={false} variant="caption" color={change >= 0 ? 'gain' : 'loss'}>
        {change >= 0 ? '▲' : '▼'} {Math.abs(change).toFixed(1)}%
      </Num>
    </Animated.View>
  );
}

const ROCKET_GAIN = 38.2;

/** Scene 3: the gain that climbs with the coin. */
export function RocketPill({
  progress,
  climb,
  coin,
  frame,
}: {
  progress: SharedValue<number>;
  climb: SharedValue<number>;
  coin: DerivedValue<ReturnType<typeof coinAt>>;
  frame: Frame;
}) {
  const text = useDerivedValue(() => pct(ROCKET_GAIN * climb.get()));
  const maxX = 276 * frame.x;
  const visible = useFade(progress, 2);
  const x = useDerivedValue(() => (visible.get() > 0 ? Math.min(coin.get().x + 14, maxX) : 0));
  const y = useDerivedValue(() => (visible.get() > 0 ? coin.get().y - 48 : 0));
  const style = useAnimatedStyle(() => ({
    opacity: visible.get(),
    transform: [{ translateX: x.get() }, { translateY: y.get() }],
  }));
  return (
    <Animated.View style={[styles.pill, styles.gainPill, style]}>
      <AnimatedText
        allowFontScaling={false}
        text={text}
        label={pct(ROCKET_GAIN)}
        color="onGain"
        align="center"
      />
    </Animated.View>
  );
}

const STEPS: { icon: IconName; label: string; x: number; y: number }[] = [
  { icon: 'coin', label: 'Bought', x: 115, y: 410 },
  { icon: 'market', label: '+38%', x: 205, y: 340 },
  { icon: 'leaders', label: 'Top 10', x: 295, y: 270 },
];
const POP = durations.base / HOPS_MS;

/** 0 to 1 over 280 ms from `start`, easing out. */
function popAt(hops: number, start: number) {
  'worklet';
  const t = Math.min(Math.max((hops - start) / POP, 0), 1);
  return 1 - (1 - t) ** 3;
}

/** Pops a view in from `start`, while the stairs are showing. */
function usePop({ progress, hops }: Pick<StairsProps, 'progress' | 'hops'>, start: number) {
  const visible = useFade(progress, 3);
  const pop = useDerivedValue(() => popAt(hops.get(), start));
  return useAnimatedStyle(() => ({
    opacity: pop.get() * visible.get(),
    transform: [{ scale: 0.6 + 0.4 * pop.get() }],
  }));
}

type StairsProps = { progress: SharedValue<number>; hops: SharedValue<number>; frame: Frame };

/** Scene 4: a milestone pops in under each step the coin lands on, then gets ticked off. */
export function Milestones({ progress, hops, frame }: StairsProps) {
  const pill = usePop({ progress, hops }, landingTime(4));
  return (
    <>
      {STEPS.map((step, i) => (
        <Milestone
          key={step.label}
          {...step}
          landing={i + 1}
          progress={progress}
          hops={hops}
          frame={frame}
        />
      ))}
      <Animated.View
        style={[
          styles.pill,
          styles.accentPill,
          // Measured up from the top step, so the coin never covers it on a short phone.
          { left: 300 * frame.x, top: 200 * frame.y - 50 },
          pill,
        ]}
      >
        <Label allowFontScaling={false} color="onAccent">
          #1 today
        </Label>
      </Animated.View>
    </>
  );
}

function Milestone({
  icon,
  label,
  x,
  y,
  landing,
  progress,
  hops,
  frame,
}: (typeof STEPS)[number] & StairsProps & { landing: number }) {
  const box = usePop({ progress, hops }, landingTime(landing));
  const ticked = useDerivedValue(() => popAt(hops.get(), takeoffTime(landing)));
  const before = useAnimatedStyle(() => ({ opacity: 1 - ticked.get() }));
  const after = useAnimatedStyle(() => ({ opacity: ticked.get() }));
  return (
    <Animated.View
      style={[
        styles.milestone,
        { left: x * frame.x - MILESTONE_WIDTH / 2, top: y * frame.y + space[8] },
        box,
      ]}
    >
      <View style={styles.milestoneIcon}>
        <Animated.View style={before}>
          <Icon name={icon} />
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, after]}>
          <Icon name="done" color="gain" />
        </Animated.View>
      </View>
      <Caption allowFontScaling={false} color="text2">
        {label}
      </Caption>
    </Animated.View>
  );
}

const FRIENDS = [
  { initial: 'R', change: 12.8, u: 0.48, tile: memeTiles[1] },
  { initial: 'P', change: 6.2, u: 0.66, tile: memeTiles[2] },
  { initial: 'S', change: 2, u: 0.84, tile: memeTiles[4] },
] as const;
const YOU_U = 0.3;
const FRIEND_WIDTH = 72;

type WaveProps = { progress: SharedValue<number>; line: DerivedValue<number[]> };

/** Scene 5: friends on the same wave as your coin. They ride the line while it morphs. */
export function Friends({ progress, line }: WaveProps) {
  const you = useOnWave({ progress, line }, YOU_U, space[16]);
  return (
    <>
      {FRIENDS.map((friend) => (
        <Friend key={friend.initial} {...friend} progress={progress} line={line} />
      ))}
      <Animated.View style={[styles.onWave, you]}>
        <Num allowFontScaling={false} color="accent">
          You +4.1%
        </Num>
      </Animated.View>
    </>
  );
}

function Friend({
  initial,
  change,
  u,
  tile,
  progress,
  line,
}: (typeof FRIENDS)[number] & WaveProps) {
  // The avatar's centre is 46 px above the line.
  const style = useOnWave({ progress, line }, u, -46 - sizes.friend / 2);
  return (
    <Animated.View style={[styles.onWave, style]}>
      <View style={[styles.avatar, { backgroundColor: tile }]}>
        <Label allowFontScaling={false}>{initial}</Label>
      </View>
      <Num allowFontScaling={false} variant="caption" color="gain">
        +{change.toFixed(1)}%
      </Num>
    </Animated.View>
  );
}

function useOnWave({ progress, line }: WaveProps, u: number, offsetY: number) {
  const visible = useFade(progress, 4);
  const x = useDerivedValue(() =>
    visible.get() > 0 ? pointAt(line.get(), u).x - FRIEND_WIDTH / 2 : 0,
  );
  const y = useDerivedValue(() => (visible.get() > 0 ? pointAt(line.get(), u).y + offsetY : 0));
  return useAnimatedStyle(() => ({
    opacity: visible.get(),
    transform: [{ translateX: x.get() }, { translateY: y.get() }],
  }));
}

/** Holds the overlays. They are decoration: the scene's own label describes them. */
export function Overlays({ children }: PropsWithChildren) {
  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      {children}
    </View>
  );
}

const MILESTONE_WIDTH = 72;

const styles = StyleSheet.create({
  counterRow: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  counter: { alignItems: 'center' },
  chip: {
    position: 'absolute',
    transformOrigin: 'top left',
    height: sizes.tag,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    paddingHorizontal: space[8],
    borderRadius: radii.chip,
    backgroundColor: colors.surface,
    borderWidth: sizes.hairline,
    borderColor: colors.line,
  },
  chipTile: { width: sizes.swatch, height: sizes.swatch, borderRadius: space[4] },
  pill: {
    position: 'absolute',
    height: sizes.tag,
    justifyContent: 'center',
    paddingHorizontal: space[12],
    borderRadius: radii.pill,
  },
  gainPill: { left: 0, top: 0, backgroundColor: colors.gain },
  accentPill: { backgroundColor: colors.accent },
  milestone: { position: 'absolute', width: MILESTONE_WIDTH, alignItems: 'center' },
  milestoneIcon: { width: sizes.icon, height: sizes.icon },
  onWave: { position: 'absolute', left: 0, top: 0, width: FRIEND_WIDTH, alignItems: 'center' },
  avatar: {
    width: sizes.friend,
    height: sizes.friend,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

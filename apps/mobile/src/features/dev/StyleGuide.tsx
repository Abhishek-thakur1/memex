import { useState, type PropsWithChildren } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { router } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';
import { forgetOnboarding } from '@/features/onboarding/seen';
import { HealthLine } from '@/features/health/components/HealthLine';
import { MOCK_MODES, setMockMode, useMockMode } from '@/mocks/respond';
import { coins } from '@/lib/format';
import {
  colors,
  durations,
  memeTiles,
  opacities,
  pressScale,
  radii,
  sizes,
  space,
  type ColorToken,
} from '@/theme';
import {
  AnimatedChartLine,
  AnimatedNumber,
  Avatar,
  Body,
  BottomSheet,
  Button,
  Caption,
  Card,
  Change,
  CheckCard,
  Chip,
  Disclaimer,
  Display,
  Entrance,
  haptics,
  Heading,
  Hero,
  Icon,
  Label,
  Num,
  PickChip,
  ProgressBar,
  Segments,
  Skeleton,
  Sparkline,
  TextField,
  Title,
  ToggleRow,
  type IconName,
} from '@/ui';

const SHAPES = {
  Rise: [10, 12, 11, 15, 18, 17, 23, 27],
  Fall: [27, 25, 26, 20, 17, 18, 12, 10],
  Spike: [10, 11, 10, 38, 22, 14, 12, 13, 12, 11, 12, 14],
  Flat: [10, 10, 10, 10],
} as const;
type Shape = keyof typeof SHAPES;
const SHAPE_NAMES = Object.keys(SHAPES) as Shape[];
const ICONS: IconName[] = ['market', 'swipe', 'leaders', 'portfolio', 'bell', 'streak', 'add'];

function Section({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <View style={styles.section}>
      <Label color="text3">{title}</Label>
      {children}
    </View>
  );
}

export function StyleGuide() {
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Display>MemeX design system</Display>
      <HealthLine />
      <Button
        label="Replay onboarding"
        variant="secondary"
        onPress={async () => {
          await forgetOnboarding();
          router.dismissAll();
          router.replace('/onboarding');
        }}
      />
      <MockServer />
      <Section title="Colour">
        {(Object.keys(colors) as ColorToken[]).map((name) => (
          <View key={name} style={styles.row}>
            <View style={[styles.swatch, { backgroundColor: colors[name] }]} />
            <Label style={styles.grow}>{name}</Label>
            <Caption>{colors[name]}</Caption>
          </View>
        ))}
        <View style={styles.wrap}>
          {memeTiles.map((c) => (
            <View key={c} style={[styles.swatch, { backgroundColor: c }]} />
          ))}
        </View>
      </Section>
      <Section title="Type">
        <Hero>{coins(16_902_750)}</Hero>
        <Display>Buy early.</Display>
        <Title>Your holdings</Title>
        <Heading>Trending now</Heading>
        <Body>Placement season vs my CGPA</Body>
        <Label>Holders · 214</Label>
        <Caption>Every number uses tabular figures</Caption>
        <Num>{coins(1_111_110)}</Num>
        <Num>{coins(8_888_880)}</Num>
      </Section>
      <Section title="Space">
        <View style={styles.wrap}>
          {Object.values(space).map((s) => (
            <View key={s} style={styles.sample}>
              <View style={{ width: s, height: s, backgroundColor: colors.accent }} />
              <Caption>{s}</Caption>
            </View>
          ))}
        </View>
      </Section>
      <Section title="Radius">
        <View style={styles.wrap}>
          {Object.entries(radii).map(([name, r]) => (
            <View key={name} style={styles.sample}>
              <View style={[styles.corner, { borderRadius: r }]} />
              <Caption>
                {name} {r}
              </Caption>
            </View>
          ))}
        </View>
      </Section>
      <Motion />
      <Chart />
      <Numbers />
      <Section title="Buttons">
        <View style={styles.wrap}>
          <Button label="Buy" variant="buy" style={styles.grow} />
          <Button label="Sell" variant="secondary" style={styles.grow} />
          <Button label="Continue" style={styles.grow} />
        </View>
        <Button label="Not enough coins" disabled />
        <Button label="Claim +500" compact style={styles.start} />
      </Section>
      <Controls />
      <Section title="Haptics">
        <View style={styles.wrap}>
          {(['selection', 'tick', 'confirm', 'success'] as const).map((h) => (
            <Chip key={h} label={h} selected={false} onPress={haptics[h]} />
          ))}
        </View>
      </Section>
      <Section title="Icons">
        <View style={styles.wrap}>
          {ICONS.map((name) => (
            <Icon key={name} name={name} />
          ))}
        </View>
      </Section>
      <Section title="Card, change and skeleton">
        <Card style={styles.card}>
          <Label>Card</Label>
          <Change value={38.2} />
          <Change value={-6.3} />
        </Card>
        <Card style={styles.row}>
          <Skeleton width={sizes.thumb} height={sizes.thumb} />
          <View style={styles.lines}>
            <Skeleton width="70%" height={space[12]} />
            <Skeleton width="40%" height={space[12]} />
          </View>
        </Card>
      </Section>
      <Disclaimer />
    </ScrollView>
  );
}

/** Forces every mock request to be slow, empty or failing, to see those states on any screen. */
function MockServer() {
  const mode = useMockMode();
  const client = useQueryClient();
  return (
    <Section title="Mock server: pick one, then go back to any screen">
      <View style={styles.wrap}>
        {MOCK_MODES.map((m) => (
          <Chip
            key={m}
            label={m}
            selected={m === mode}
            onPress={() => {
              setMockMode(m);
              void client.resetQueries();
            }}
          />
        ))}
      </View>
    </Section>
  );
}

const TABS = [
  { key: 'one', label: 'Today' },
  { key: 'two', label: 'All-time' },
] as const;

function Controls() {
  const [on, setOn] = useState(true);
  const [tab, setTab] = useState<'one' | 'two'>('one');
  const [text, setText] = useState('');
  const [sheet, setSheet] = useState(false);
  return (
    <Section title="Controls">
      <TextField
        label="Text field"
        counter={`${text.length}/20`}
        placeholder="Type here"
        value={text}
        maxLength={20}
        onChangeText={setText}
        hint="The hint turns green or red"
      />
      <Segments options={TABS} value={tab} onChange={setTab} />
      <ToggleRow label="Toggle" note="With a note" value={on} onChange={setOn} />
      <CheckCard label="Check card" note="Something to agree to" checked={on} onChange={setOn} />
      <View style={styles.wrap}>
        <PickChip label="Pick chip" selected={on} onPress={() => setOn(!on)} />
        <Avatar name="Abhi" color="violet" />
        <Avatar name="Doge" ring={colors.gold} />
        <Sparkline data={SHAPES.Rise} up />
        <Sparkline data={SHAPES.Fall} up={false} />
      </View>
      <ProgressBar value={on ? 0.7 : 0.2} label="Sample progress" />
      <Button label="Open bottom sheet" variant="secondary" onPress={() => setSheet(true)} />
      <Modal visible={sheet} transparent statusBarTranslucent navigationBarTranslucent>
        <GestureHandlerRootView style={styles.grow}>
          {sheet && (
            <BottomSheet label="Sample sheet" onClosed={() => setSheet(false)}>
              <Title>Bottom sheet</Title>
              <Body color="text2">Drag it down, tap outside, or press back.</Body>
            </BottomSheet>
          )}
        </GestureHandlerRootView>
      </Modal>
    </Section>
  );
}

function Motion() {
  const reduced = useReducedMotion();
  const [run, setRun] = useState(0);
  return (
    <Section title="Motion">
      {Object.entries(durations).map(([name, ms]) => (
        <View key={name} style={styles.row}>
          <Label style={styles.grow}>{name}</Label>
          <Caption>{ms} ms</Caption>
        </View>
      ))}
      <Caption>
        Press scale {pressScale} · chart area {opacities.chartArea} · reduce motion{' '}
        {reduced ? 'on' : 'off'}
      </Caption>
      <View key={run} style={styles.wrap}>
        {memeTiles.map((c, i) => (
          <Entrance key={c} index={i} style={[styles.swatch, { backgroundColor: c }]} />
        ))}
      </View>
      <Button
        label="Replay stagger"
        variant="secondary"
        compact
        style={styles.start}
        onPress={() => setRun((n) => n + 1)}
      />
    </Section>
  );
}

function Chart() {
  const [shape, setShape] = useState<Shape>('Rise');
  const [scrubbed, setScrubbed] = useState<string | null>(null);
  return (
    <Section title="Chart: switch to morph, drag sideways to scrub">
      <AnimatedChartLine
        data={SHAPES[shape]}
        accessibilityLabel={`Sample chart, ${shape}`}
        onScrub={(value, index) => setScrubbed(`Point ${index + 1}: ${coins(value)}`)}
        onScrubEnd={() => setScrubbed(null)}
      />
      <Num color="text2">{scrubbed ?? 'Not scrubbing'}</Num>
      <View style={styles.wrap}>
        {SHAPE_NAMES.map((s) => (
          <Chip key={s} label={s} selected={s === shape} onPress={() => setShape(s)} />
        ))}
      </View>
    </Section>
  );
}

function Numbers() {
  const [value, setValue] = useState(16_902_750);
  return (
    <Section title="Animated number">
      <AnimatedNumber value={value} />
      <View style={styles.wrap}>
        <Button
          label="Up"
          variant="secondary"
          compact
          onPress={() => setValue((v) => v + 1234.56)}
        />
        <Button
          label="Down"
          variant="secondary"
          compact
          onPress={() => setValue((v) => v - 987.65)}
        />
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  page: { padding: space[20], gap: space[24], paddingBottom: space[40] },
  section: { gap: space[12] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[12] },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: space[12] },
  grow: { flex: 1 },
  start: { alignSelf: 'flex-start' },
  sample: { alignItems: 'center', gap: space[4] },
  swatch: {
    width: sizes.thumb,
    height: sizes.thumb,
    borderRadius: radii.chip,
    borderWidth: sizes.hairline,
    borderColor: colors.line,
  },
  corner: {
    width: sizes.button,
    height: sizes.button,
    backgroundColor: colors.surface,
    borderWidth: sizes.hairline,
    borderColor: colors.line,
  },
  card: { gap: space[8] },
  lines: { flex: 1, gap: space[8] },
});

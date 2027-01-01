import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { MyPortfolio, NetWorthRange } from '@memex/shared';
import { coins, delta } from '@/lib/format';
import { colors, radii, space } from '@/theme';
import { AnimatedChartLine, AnimatedNumber, Body, Caption, Chip, Num } from '@/ui';

const RANGES: { key: NetWorthRange; period: string }[] = [
  { key: '1D', period: 'today' },
  { key: '1W', period: 'past week' },
  { key: '1M', period: 'past month' },
  { key: 'ALL', period: 'all time' },
];

/** The big number, its change line and the chart. All three follow the finger while scrubbing. */
export function NetWorth({ data: portfolio }: { data: MyPortfolio }) {
  const [range, setRange] = useState<NetWorthRange>('1D');
  const [scrubbed, setScrubbed] = useState<number | null>(null);

  const data = portfolio.history[range];
  const first = data[0] ?? 0;
  const latest = data.at(-1) ?? 0;
  const value = scrubbed ?? latest;
  // Today counts from 00:00 IST, like the leaderboard. The line itself is the last 24 hours.
  const today = range === '1D' && scrubbed === null;
  const change = today ? portfolio.dayChange : value - first;
  const percent = today ? portfolio.dayChangePct : first === 0 ? 0 : (change / first) * 100;
  const period = RANGES.find((r) => r.key === range)?.period ?? '';

  return (
    <View>
      <View style={styles.text}>
        <View style={styles.labelRow}>
          <Body color="text2">Net worth · sell value</Body>
          <View style={styles.tag}>
            <Caption color="text2">virtual coins</Caption>
          </View>
        </View>
        <AnimatedNumber value={value} animate={scrubbed === null} />
        <Num color={change >= 0 ? 'gain' : 'loss'}>
          {delta(change, percent)}
          {scrubbed === null && <Num color="text3"> {period}</Num>}
        </Num>
      </View>
      <AnimatedChartLine
        data={data}
        accessibilityLabel={`Net worth, sell value, ${period}: ${coins(latest)} coins, ${delta(change, percent)}`}
        onScrub={setScrubbed}
        onScrubEnd={() => setScrubbed(null)}
      />
      <View style={styles.ranges} accessibilityRole="tablist">
        {RANGES.map(({ key }) => (
          <Chip key={key} label={key} selected={key === range} onPress={() => setRange(key)} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  text: { paddingHorizontal: space[20], gap: space[4] },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: space[8] },
  tag: {
    paddingHorizontal: space[8],
    borderRadius: radii.chip,
    backgroundColor: colors.accentTint,
  },
  ranges: {
    flexDirection: 'row',
    gap: space[4],
    paddingHorizontal: space[16],
    paddingTop: space[8],
  },
});

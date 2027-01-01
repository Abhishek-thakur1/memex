import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { HistoryRange, type MemeView } from '@memex/shared';
import { LikeButton } from '@/features/market/components/LikeButton';
import { MemeImage } from '@/features/market/components/MemeImage';
import { MoreSheet } from '@/features/market/components/MoreSheet';
import { ReportSheet } from '@/features/market/components/ReportSheet';
import { useLike, useMeme, usePrices } from '@/features/market/hooks';
import { TradeSheet } from '@/features/trade/components/TradeSheet';
import { coins, pct, shareCount, signed } from '@/lib/format';
import { fonts, radii, sizes, space } from '@/theme';
import {
  AnimatedChartLine,
  AnimatedNumber,
  Body,
  Button,
  Caption,
  Card,
  Chip,
  ErrorState,
  goBack,
  Header,
  IconButton,
  Num,
  Screen,
  Skeleton,
} from '@/ui';

const RANGES: Record<HistoryRange, { label: string; period: string }> = {
  '1h': { label: '1H', period: 'past hour' },
  '1d': { label: '1D', period: 'past day' },
  '7d': { label: '1W', period: 'past week' },
  all: { label: 'ALL', period: 'all time' },
};
type Sheet = 'buy' | 'sell' | 'report' | 'more';

export default function MemeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isError, isFetching, refetch } = useMeme(id);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const closed = () => setSheet(null);

  if (!data) {
    return (
      <Screen>
        <Header />
        {isError ? (
          <ErrorState what="this meme" onRetry={() => void refetch()} busy={isFetching} />
        ) : (
          <View style={styles.loading}>
            <Skeleton height={sizes.memeImage} radius={radii.card} />
            <Skeleton width="70%" height={space[24]} />
            <Skeleton width="40%" height={sizes.button} />
            <Skeleton height={sizes.chart} />
          </View>
        )}
      </Screen>
    );
  }

  const owned = data.stake?.shares ?? 0;
  return (
    <Screen edges={['top', 'bottom']}>
      <View
        style={styles.grow}
        importantForAccessibility={sheet === null ? 'auto' : 'no-hide-descendants'}
      >
        <Header
          right={
            <>
              {!data.mine && (
                <IconButton icon="flag" label="Report" onPress={() => setSheet('report')} />
              )}
              <IconButton icon="more" label="More" onPress={() => setSheet('more')} />
            </>
          }
        />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.page}>
          <Detail meme={data} />
        </ScrollView>
        <View style={styles.footer}>
          <Button
            label="Sell"
            variant="secondary"
            disabled={owned === 0}
            style={styles.grow}
            onPress={() => setSheet('sell')}
          />
          <Button label="Buy" variant="buy" style={styles.grow} onPress={() => setSheet('buy')} />
        </View>
      </View>

      {(sheet === 'buy' || sheet === 'sell') && (
        <TradeSheet
          memeId={data.id}
          title={data.title}
          supply={data.supply}
          side={sheet}
          owned={owned}
          onClosed={closed}
        />
      )}
      {sheet === 'report' && <ReportSheet memeId={data.id} onClosed={closed} />}
      {sheet === 'more' && (
        <MoreSheet
          caption={data.title}
          creatorName={data.creatorName}
          change={data.change24h}
          mine={data.mine}
          onBlocked={goBack}
          onClosed={closed}
        />
      )}
    </Screen>
  );
}

function Detail({ meme }: { meme: MemeView }) {
  const [range, setRange] = useState<HistoryRange>('1d');
  const [scrubbed, setScrubbed] = useState<number | null>(null);
  const like = useLike();

  const { data, isError, refetch } = usePrices(meme.id, range, meme.supply);
  const first = data?.[0] ?? meme.price;
  const price = scrubbed ?? meme.price;
  const change = range === '1d' && scrubbed === null ? meme.change24h : (price / first - 1) * 100;

  return (
    <>
      <View style={styles.padded}>
        <MemeImage
          id={meme.id}
          imageUrl={meme.imageUrl}
          caption={meme.title}
          height={sizes.memeImage}
        />
        <View style={styles.titleRow}>
          <View style={styles.grow}>
            <Body style={styles.strong}>{meme.title}</Body>
            <Caption>
              @{meme.creatorName} · {meme.holders} {meme.holders === 1 ? 'holder' : 'holders'}
            </Caption>
          </View>
          <LikeButton
            liked={meme.liked}
            likes={meme.likes}
            onChange={(on) => like.mutate({ id: meme.id, liked: on })}
          />
        </View>
        <View>
          <View style={styles.price}>
            {/* The extra View lines its text up with the words beside it. */}
            <View>
              <AnimatedNumber value={price} animate={scrubbed === null} />
            </View>
            <Body color="text3">coins / share</Body>
          </View>
          <Num color={change >= 0 ? 'gain' : 'loss'}>
            {pct(change)}
            {scrubbed === null && <Num color="text3"> {RANGES[range].period}</Num>}
          </Num>
        </View>
      </View>
      {data ? (
        <AnimatedChartLine
          data={data}
          accessibilityLabel={`Price ${RANGES[range].period}: ${coins(meme.price)} coins, ${pct(change)}`}
          onScrub={setScrubbed}
          onScrubEnd={() => setScrubbed(null)}
        />
      ) : isError ? (
        <View style={styles.noChart}>
          <Body color="text2">Couldn’t load the chart.</Body>
          <Button label="Try again" variant="secondary" compact onPress={() => void refetch()} />
        </View>
      ) : (
        <Skeleton height={sizes.chart} />
      )}
      <View style={styles.ranges} accessibilityRole="tablist">
        {HistoryRange.options.map((r) => (
          <Chip
            key={r}
            label={RANGES[r].label}
            selected={r === range}
            onPress={() => setRange(r)}
          />
        ))}
      </View>
      {meme.stake && (
        <Card style={styles.position}>
          <Figure label="You own" value={shareCount(meme.stake.shares)} />
          <Figure label="Value" value={coins(meme.stake.value)} />
          <Figure label="Your P/L" value={signed(meme.stake.profit)} up={meme.stake.profit >= 0} />
        </Card>
      )}
    </>
  );
}

function Figure({ label, value, up }: { label: string; value: string; up?: boolean }) {
  return (
    <View style={styles.grow}>
      <Caption>{label}</Caption>
      <Num
        variant="body"
        style={styles.strong}
        color={up === undefined ? 'text' : up ? 'gain' : 'loss'}
      >
        {value}
      </Num>
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { padding: space[20], gap: space[16] },
  page: { paddingBottom: space[24] },
  padded: { paddingHorizontal: space[20], gap: space[12] },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space[12] },
  price: { flexDirection: 'row', alignItems: 'baseline', gap: space[8] },
  strong: { fontFamily: fonts.semibold },
  grow: { flex: 1 },
  noChart: {
    height: sizes.chart,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[12],
  },
  ranges: {
    flexDirection: 'row',
    gap: space[4],
    paddingHorizontal: space[16],
    paddingVertical: space[8],
  },
  position: {
    flexDirection: 'row',
    gap: space[8],
    marginTop: space[8],
    marginHorizontal: space[20],
    padding: space[16],
  },
  footer: {
    flexDirection: 'row',
    gap: space[12],
    paddingHorizontal: space[20],
    paddingVertical: space[12],
  },
});

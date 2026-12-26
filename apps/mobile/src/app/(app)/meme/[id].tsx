import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { PriceRange, type MemeDetail } from '@memex/shared';
import { LikeButton } from '@/features/market/components/LikeButton';
import { MemeImage } from '@/features/market/components/MemeImage';
import { MoreSheet } from '@/features/market/components/MoreSheet';
import { ReportSheet } from '@/features/market/components/ReportSheet';
import { useLike, useMeme } from '@/features/market/hooks';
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

const PERIOD: Record<PriceRange, string> = { '1D': 'today', '1W': 'past week', ALL: 'all time' };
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

  const owned = data.position?.shares ?? 0;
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
          caption={data.caption}
          price={data.price}
          side={sheet}
          owned={owned}
          onClosed={closed}
        />
      )}
      {sheet === 'report' && <ReportSheet memeId={data.id} onClosed={closed} />}
      {sheet === 'more' && (
        <MoreSheet
          caption={data.caption}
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

function Detail({ meme }: { meme: MemeDetail }) {
  const [range, setRange] = useState<PriceRange>('1D');
  const [scrubbed, setScrubbed] = useState<number | null>(null);
  const like = useLike(meme.id);

  const data = meme.history[range];
  const first = data[0] ?? meme.price;
  const price = scrubbed ?? meme.price;
  const change = range === '1D' && scrubbed === null ? meme.change24h : (price / first - 1) * 100;

  return (
    <>
      <View style={styles.padded}>
        <MemeImage
          id={meme.id}
          imageUrl={meme.imageUrl}
          caption={meme.caption}
          height={sizes.memeImage}
        />
        <View style={styles.titleRow}>
          <View style={styles.grow}>
            <Body style={styles.strong}>{meme.caption}</Body>
            <Caption>
              @{meme.creatorName} · {meme.holders} {meme.holders === 1 ? 'holder' : 'holders'}
            </Caption>
          </View>
          <LikeButton liked={meme.liked} likes={meme.likes} onChange={(on) => like.mutate(on)} />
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
            {scrubbed === null && <Num color="text3"> {PERIOD[range]}</Num>}
          </Num>
        </View>
      </View>
      <AnimatedChartLine
        data={data}
        accessibilityLabel={`Price ${PERIOD[range]}: ${coins(meme.price)} coins, ${pct(change)}`}
        onScrub={setScrubbed}
        onScrubEnd={() => setScrubbed(null)}
      />
      <View style={styles.ranges} accessibilityRole="tablist">
        {PriceRange.options.map((r) => (
          <Chip key={r} label={r} selected={r === range} onPress={() => setRange(r)} />
        ))}
      </View>
      {meme.position && (
        <Card style={styles.position}>
          <Figure label="You own" value={shareCount(meme.position.shares)} />
          <Figure label="Value" value={coins(meme.position.value)} />
          <Figure
            label="Your P/L"
            value={signed(meme.position.profit)}
            up={meme.position.profit >= 0}
          />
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

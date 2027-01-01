import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import {
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { STARTING_COINS, type MemeSummary } from '@memex/shared';
import { enterApp } from '@/features/auth/enter';
import { useSession } from '@/features/auth/session';
import { MemeTile } from '@/features/market/components/MemeTile';
import { useMemes } from '@/features/market/hooks';
import { buyTenCost, useBuyTen } from '@/features/trade/hooks';
import { coins, wholeCoins } from '@/lib/format';
import { colors, durations, easings, fonts, radii, sizes, space } from '@/theme';
import {
  AnimatedText,
  Body,
  Button,
  Caption,
  Card,
  Change,
  Entrance,
  ErrorState,
  FormScreen,
  Num,
  Skeleton,
  StateView,
  Title,
} from '@/ui';

function Balance() {
  const reduced = useReducedMotion();
  const shown = useSharedValue(reduced ? STARTING_COINS : 0);
  useEffect(() => {
    if (!reduced)
      shown.set(withTiming(STARTING_COINS, { duration: durations.count, easing: easings.out }));
  }, [reduced, shown]);
  const text = useDerivedValue(() => wholeCoins(shown.get()));
  return (
    <View style={styles.balance}>
      <AnimatedText text={text} label={wholeCoins(STARTING_COINS)} variant="counter" />
      <Body color="text2">coins</Body>
    </View>
  );
}

export default function WelcomeScreen() {
  const user = useSession();
  const movers = useMemes('top');
  const buyTen = useBuyTen();
  if (!user) return <Redirect href="/sign-in" />;

  const buy = (meme: MemeSummary) =>
    buyTen.buy(meme, ({ trade }) => {
      enterApp();
      router.push({ pathname: '/trade/[id]', params: { id: trade.id } });
    });
  const busyId = buyTen.isPending ? buyTen.variables?.memeId : undefined;

  return (
    <FormScreen
      footer={
        <>
          {buyTen.isError && (
            <Caption color="loss" style={styles.center} accessibilityLiveRegion="polite">
              {buyTen.error.message}
            </Caption>
          )}
          <Button
            label="Look around first"
            variant="secondary"
            disabled={buyTen.isPending}
            onPress={enterApp}
          />
        </>
      }
    >
      <View style={styles.top}>
        <Body color="text2">Welcome, @{user.username}</Body>
        <View>
          <Caption>Your starting balance</Caption>
          <Balance />
        </View>
        <View style={styles.pill}>
          <View style={styles.dot} />
          <Caption color="text2">Virtual coins · not real money</Caption>
        </View>
      </View>
      <View style={styles.title}>
        <Title accessibilityRole="header">Make your first trade</Title>
        <Body color="text2">
          Here are three to start with. 10 shares is a small first bet. You can sell any time.
        </Body>
      </View>
      <View style={styles.list}>
        {movers.data ? (
          movers.data.length === 0 ? (
            <StateView title="No memes listed yet" note="Look around, and check back soon." />
          ) : (
            movers.data.slice(0, 3).map((meme, i) => (
              <Entrance key={meme.id} index={i}>
                <Card style={styles.row}>
                  <MemeTile id={meme.id} imageUrl={meme.imageUrl} size={sizes.thumbLarge} />
                  <View style={styles.grow}>
                    <Body numberOfLines={1} style={styles.strong}>
                      {meme.title}
                    </Body>
                    <View style={styles.price}>
                      <Num>{coins(meme.price)}</Num>
                      <Change value={meme.change24h} />
                    </View>
                  </View>
                  <Button
                    label={busyId === meme.id ? 'Buying…' : 'Buy 10'}
                    detail={coins(buyTenCost(meme))}
                    variant="buy"
                    compact
                    busy={buyTen.isPending}
                    accessibilityLabel={`Buy 10 shares of ${meme.title} for ${coins(buyTenCost(meme))} coins`}
                    onPress={() => buy(meme)}
                  />
                </Card>
              </Entrance>
            ))
          )
        ) : movers.isError ? (
          <ErrorState
            what="the movers"
            onRetry={() => void movers.refetch()}
            busy={movers.isFetching}
          />
        ) : (
          [0, 1, 2].map((i) => <Skeleton key={i} height={sizes.tabBar} radius={radii.card} />)
        )}
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  top: { gap: space[12], paddingTop: space[16] },
  balance: { flexDirection: 'row', alignItems: 'baseline', gap: space[8] },
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    paddingHorizontal: space[12],
    paddingVertical: space[8],
    borderRadius: radii.chip,
    backgroundColor: colors.surface,
  },
  dot: {
    width: sizes.dot,
    height: sizes.dot,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
  },
  title: { gap: space[8] },
  list: { gap: space[12] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[12] },
  price: { flexDirection: 'row', gap: space[8] },
  grow: { flex: 1 },
  strong: { fontFamily: fonts.semibold },
  center: { textAlign: 'center' },
});

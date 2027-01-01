import { memo } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import type { MemeSummary } from '@memex/shared';
import { LikeButton } from '@/features/market/components/LikeButton';
import { MemeImage } from '@/features/market/components/MemeImage';
import { useLike } from '@/features/market/hooks';
import { buyTenCost, useBuyTen } from '@/features/trade/hooks';
import { coins, pct } from '@/lib/format';
import { avatarColors, fonts, sizes, space } from '@/theme';
import {
  Avatar,
  Body,
  Button,
  Caption,
  Change,
  haptics,
  Icon,
  Label,
  Num,
  PressableScale,
} from '@/ui';

/** One meme filling the screen. The picture takes whatever height the rest leaves. */
function FeedCardBase({
  item,
  height,
  width,
}: {
  item: MemeSummary;
  height: number;
  width: number;
}) {
  const like = useLike();
  const buyTen = useBuyTen();
  const picture = Math.min(width, height - DETAILS);
  const bought = buyTen.data?.trade;

  return (
    <View style={[styles.card, { height }]}>
      <PressableScale
        accessibilityLabel={`Open ${item.title}`}
        style={styles.picture}
        onPress={() => router.push({ pathname: '/meme/[id]', params: { id: item.id } })}
      >
        <MemeImage
          id={item.id}
          imageUrl={item.imageUrl}
          caption={item.title}
          height={picture}
          round={false}
        />
      </PressableScale>

      <View style={styles.details}>
        <View style={styles.row}>
          <View style={styles.main}>
            <View style={styles.creator}>
              <Avatar name={item.creatorName} ring={avatarColors[item.creatorColor]} />
              <Body numberOfLines={1} style={[styles.strong, styles.shrink]}>
                @{item.creatorName}
              </Body>
            </View>
            <Body numberOfLines={2}>
              {item.title} · {item.holders} {item.holders === 1 ? 'holder' : 'holders'}
            </Body>
          </View>
          <View style={styles.actions}>
            <LikeButton
              stacked
              liked={item.liked}
              likes={item.likes}
              onChange={(liked) => like.mutate({ id: item.id, liked })}
            />
            <PressableScale
              accessibilityLabel="Share"
              style={styles.share}
              onPress={() => {
                Share.share({
                  message: `“${item.title}” on MemeX: ${pct(item.change24h)} today.`,
                }).catch(() => {});
              }}
            >
              <Icon name="share" size={space[24]} />
              <Label>Share</Label>
            </PressableScale>
          </View>
        </View>

        <View style={styles.buyRow}>
          <View style={styles.grow}>
            <Num variant="title">{coins(item.price)}</Num>
            <View style={styles.today}>
              <Change value={item.change24h} />
              <Label color="text3">today</Label>
            </View>
          </View>
          <Button
            label={buyTen.isPending ? 'Buying…' : 'Buy 10'}
            detail={`${coins(buyTenCost(item))} coins`}
            variant="buy"
            busy={buyTen.isPending}
            accessibilityLabel={`Buy 10 shares for ${coins(buyTenCost(item))} coins`}
            onPress={() => buyTen.buy(item, () => haptics.success())}
          />
        </View>
        <View style={styles.status} accessibilityLiveRegion="polite">
          {buyTen.isError ? (
            <Caption color="loss">{buyTen.error.message}</Caption>
          ) : bought ? (
            <Caption color="text2">✓ Bought 10 for {coins(bought.amount)} coins</Caption>
          ) : (
            <Caption>Swipe up for the next meme</Caption>
          )}
        </View>
      </View>
    </View>
  );
}
export const FeedCard = memo(FeedCardBase);

/** Room for everything under the picture, at the default text size. */
const DETAILS = 272;

const styles = StyleSheet.create({
  card: { overflow: 'hidden' },
  picture: { flexGrow: 0 },
  details: {
    flex: 1,
    justifyContent: 'space-between',
    gap: space[8],
    paddingHorizontal: space[16],
    paddingTop: space[8],
    paddingBottom: space[8],
  },
  row: { flexDirection: 'row', gap: space[12] },
  main: { flex: 1, gap: space[8] },
  shrink: { flexShrink: 1 },
  creator: { flexDirection: 'row', alignItems: 'center', gap: space[12] },
  actions: { alignItems: 'center', gap: space[8] },
  share: {
    minWidth: sizes.button,
    minHeight: sizes.touch,
    alignItems: 'center',
    gap: space[4],
  },
  buyRow: { flexDirection: 'row', alignItems: 'center', gap: space[12] },
  today: { flexDirection: 'row', gap: space[4] },
  grow: { flex: 1 },
  strong: { fontFamily: fonts.semibold },
  status: { alignItems: 'center' },
});

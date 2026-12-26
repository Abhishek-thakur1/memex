import { memo } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import type { FeedItem } from '@memex/shared';
import { LikeButton } from '@/features/market/components/LikeButton';
import { MemeImage } from '@/features/market/components/MemeImage';
import { useBuyTen } from '@/features/trade/hooks';
import { coins, pct } from '@/lib/format';
import { ago } from '@/lib/time';
import { avatarColors, colors, fonts, radii, sizes, space } from '@/theme';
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
import { useFeedLike, useFollow } from '../hooks';

/** One meme filling the screen. The picture takes whatever height the rest leaves. */
function FeedCardBase({ item, height, width }: { item: FeedItem; height: number; width: number }) {
  const like = useFeedLike();
  const follow = useFollow();
  const buyTen = useBuyTen();
  const picture = Math.min(width, height - DETAILS);
  const bought = buyTen.data?.trade;

  return (
    <View style={[styles.card, { height }]}>
      <PressableScale
        accessibilityLabel={`Open ${item.caption}`}
        style={styles.picture}
        onPress={() => router.push({ pathname: '/meme/[id]', params: { id: item.id } })}
      >
        <MemeImage
          id={item.id}
          imageUrl={item.imageUrl}
          caption={item.caption}
          height={picture}
          round={false}
        />
      </PressableScale>

      <View style={styles.details}>
        <View style={styles.row}>
          <View style={styles.main}>
            {item.lastTrade && (
              <View style={styles.trade}>
                <View style={styles.live} />
                <Caption color="text2" numberOfLines={1}>
                  <Caption color="text" style={styles.strong}>
                    @{item.lastTrade.username}
                  </Caption>{' '}
                  bought {item.lastTrade.shares} · {ago(item.lastTrade.at)}
                </Caption>
              </View>
            )}
            <View style={styles.creator}>
              <Avatar name={item.creatorName} ring={avatarColors[item.creatorColor]} />
              <Body numberOfLines={1} style={[styles.strong, styles.shrink]}>
                {item.mine ? 'You' : `@${item.creatorName}`}
              </Body>
              {!item.mine && (
                <Button
                  label={item.following ? 'Following' : 'Follow'}
                  accessibilityLabel={`${item.following ? 'Unfollow' : 'Follow'} ${item.creatorName}`}
                  variant={item.following ? 'secondary' : 'primary'}
                  compact
                  onPress={() =>
                    follow.mutate({ username: item.creatorName, following: !item.following })
                  }
                />
              )}
            </View>
            <Body numberOfLines={2}>
              {item.caption} · {item.holders} {item.holders === 1 ? 'holder' : 'holders'}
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
                  message: `“${item.caption}” on MemeX: ${pct(item.change24h)} today.`,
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
            detail={`${coins(item.buy10Cost)} coins`}
            variant="buy"
            busy={buyTen.isPending}
            accessibilityLabel={`Buy 10 shares for ${coins(item.buy10Cost)} coins`}
            onPress={() => buyTen.buy(item, () => haptics.success())}
          />
        </View>
        <View style={styles.status} accessibilityLiveRegion="polite">
          {buyTen.isError ? (
            <Caption color="loss">{buyTen.error.message}</Caption>
          ) : bought ? (
            <Caption color="text2">✓ Bought 10 for {coins(bought.total)} coins</Caption>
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
  trade: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    paddingHorizontal: space[12],
    paddingVertical: space[4],
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
  },
  live: {
    width: sizes.dot,
    height: sizes.dot,
    borderRadius: radii.pill,
    backgroundColor: colors.gain,
  },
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

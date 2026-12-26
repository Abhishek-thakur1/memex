import { memo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';
import type { ActivityItem } from '@memex/shared';
import { useFollow } from '@/features/feed/hooks';
import { shareCount, wholeCoins } from '@/lib/format';
import { ago } from '@/lib/time';
import { colors, fonts, radii, sizes, space, type ColorToken } from '@/theme';
import { Avatar, Body, Button, Caption, Icon, PressableScale, type IconName } from '@/ui';

const B = ({ children }: { children: ReactNode }) => <Body style={styles.strong}>{children}</Body>;

type Shown = {
  text: ReactNode;
  note: string;
  icon?: { name: IconName; color: ColorToken; tint: string };
  href?: Href;
};

const meme = (id: string): Href => ({ pathname: '/meme/[id]', params: { id } });
const accent = (name: IconName) => ({ name, color: 'accent' as const, tint: colors.accentTint });

/** What each kind of event says, looks like and opens. */
function describe(a: ActivityItem): Shown {
  switch (a.kind) {
    case 'meme_bought':
      return {
        text: (
          <>
            <B>{a.buyers} people</B> bought your meme <B>{a.caption}</B>
          </>
        ),
        note: `It’s ${a.changePct >= 0 ? 'up' : 'down'} ${Math.abs(a.changePct).toFixed(1)}%`,
        icon: { name: 'market', color: 'gain', tint: colors.gainTint },
        href: meme(a.memeId),
      };
    case 'followed':
      return {
        text: (
          <>
            <B>@{a.username}</B> started following you
          </>
        ),
        note: a.rankToday === null ? 'New follower' : `#${a.rankToday} today`,
      };
    case 'rank_up':
      return {
        text: (
          <>
            You climbed to <B>#{a.rank}</B> today
          </>
        ),
        note: `${a.placesToGo} places to the Top ${a.milestone}`,
        icon: accent('leaders'),
        href: '/leaderboard',
      };
    case 'holding_moved': {
      const up = a.changePct >= 0;
      return {
        text: (
          <>
            <B>{a.caption}</B> {up ? 'rose' : 'fell'} {Math.abs(a.changePct).toFixed(1)}% since you
            bought
          </>
        ),
        note: `You hold ${shareCount(a.shares)}`,
        icon: up
          ? { name: 'market', color: 'gain', tint: colors.gainTint }
          : { name: 'down', color: 'loss', tint: colors.lossTint },
        href: meme(a.memeId),
      };
    }
    case 'meme_listed':
      return {
        text: (
          <>
            Your meme <B>{a.caption}</B> is listed
          </>
        ),
        note: 'Passed the safety check',
        icon: accent('done'),
        href: meme(a.memeId),
      };
    case 'quests_done':
      return {
        text: (
          <>
            All {a.quests} quests done: <B>+{wholeCoins(a.reward)} coins</B>
          </>
        ),
        note: `Day ${a.streakDays} streak`,
        icon: accent('streak'),
      };
  }
}

function ActivityRowBase({ item }: { item: ActivityItem }) {
  const { text, note, icon, href } = describe(item);
  const follow = useFollow();
  return (
    <PressableScale
      disabled={href === undefined}
      accessibilityRole={href === undefined ? 'none' : 'button'}
      style={[styles.row, item.unread && styles.unread]}
      onPress={() => href !== undefined && router.push(href)}
    >
      {icon ? (
        <View style={[styles.icon, { backgroundColor: icon.tint }]}>
          <Icon name={icon.name} color={icon.color} />
        </View>
      ) : (
        <Avatar name={item.kind === 'followed' ? item.username : '?'} size={sizes.touch} />
      )}
      <View style={styles.grow}>
        <Body>{text}</Body>
        <Caption>
          {note} · {ago(item.at)}
        </Caption>
      </View>
      {item.kind === 'followed' && (
        <Button
          label={item.followingBack ? 'Following' : 'Follow back'}
          variant={item.followingBack ? 'secondary' : 'primary'}
          compact
          onPress={() => follow.mutate({ username: item.username, following: !item.followingBack })}
        />
      )}
      {item.unread && <View style={styles.dot} accessibilityLabel="New" />}
    </PressableScale>
  );
}
export const ActivityRow = memo(ActivityRowBase);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    marginHorizontal: space[12],
    marginBottom: space[4],
    padding: space[8],
    paddingVertical: space[12],
    borderRadius: radii.button,
  },
  unread: { backgroundColor: colors.surface },
  icon: {
    width: sizes.touch,
    height: sizes.touch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
  },
  grow: { flex: 1 },
  strong: { fontFamily: fonts.semibold },
  dot: {
    width: sizes.dot,
    height: sizes.dot,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
  },
});

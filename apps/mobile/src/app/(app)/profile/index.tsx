import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import type { Badge, Profile } from '@memex/shared';
import { SettingsRow } from '@/features/profile/SettingsRow';
import { StreakRing } from '@/features/profile/StreakRing';
import { useProfile } from '@/features/profile/hooks';
import { useSignOut } from '@/features/settings/hooks';
import { colors, fonts, radii, sizes, space } from '@/theme';
import {
  Avatar,
  Body,
  BottomSheet,
  Button,
  Caption,
  Card,
  ErrorState,
  Header,
  Icon,
  Label,
  Num,
  PressableScale,
  ProgressBar,
  Screen,
  Skeleton,
  Title,
  useCloseSheet,
} from '@/ui';

export default function ProfileScreen() {
  const { data, isError, isFetching, refetch } = useProfile();
  const [leaving, setLeaving] = useState(false);

  return (
    <Screen edges={['top', 'bottom']}>
      <View
        style={styles.grow}
        importantForAccessibility={leaving ? 'no-hide-descendants' : 'auto'}
      >
        <Header
          right={
            <PressableScale
              accessibilityLabel="Edit profile"
              style={styles.edit}
              onPress={() => router.push('/profile/edit')}
            >
              <Body color="text2">Edit</Body>
            </PressableScale>
          }
        />
        <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
          {data ? (
            <About profile={data} />
          ) : isError ? (
            <ErrorState what="your profile" onRetry={() => void refetch()} busy={isFetching} />
          ) : (
            <>
              <Skeleton height={sizes.avatarLarge} />
              <Skeleton height={sizes.codeBox} />
              <Skeleton height={sizes.tabBar} radius={radii.card} />
              <Skeleton height={sizes.checkCircle} />
            </>
          )}
          {/* Outside the loaded part: signing out must work even when the profile doesn't load. */}
          <View>
            <SettingsRow
              label="Notifications"
              onPress={() => router.push('/settings/notifications')}
            />
            <SettingsRow label="Blocked users" onPress={() => router.push('/settings/blocked')} />
            <SettingsRow
              label="Help, privacy & terms"
              onPress={() => router.push('/settings/help')}
            />
            <SettingsRow label="Sign out" onPress={() => setLeaving(true)} />
            <SettingsRow
              label="Delete account"
              color="loss"
              onPress={() => router.push('/settings/delete-account')}
            />
          </View>
        </ScrollView>
      </View>
      {leaving && (
        <BottomSheet label="Sign out" onClosed={() => setLeaving(false)}>
          <SignOut />
        </BottomSheet>
      )}
    </Screen>
  );
}

function SignOut() {
  const signOut = useSignOut();
  const close = useCloseSheet();
  return (
    <>
      <Title accessibilityRole="header">Sign out?</Title>
      <Body color="text2">Your coins and memes will be here when you come back.</Body>
      {signOut.isError && <Body color="loss">{signOut.error.message} Try again.</Body>}
      <Button
        label={signOut.isPending ? 'Signing out…' : 'Sign out'}
        variant="light"
        busy={signOut.isPending}
        onPress={() => signOut.mutate()}
      />
      <Button label="Stay" variant="secondary" disabled={signOut.isPending} onPress={close} />
    </>
  );
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function About({ profile: p }: { profile: Profile }) {
  const toGo = Math.max(0, p.streakGoal - p.streakDays);
  return (
    <>
      <View style={styles.top}>
        <StreakRing
          value={Math.min(p.streakDays / p.streakGoal, 1)}
          label={`${p.streakDays} of ${p.streakGoal} streak days`}
        >
          <Avatar name={p.username} color={p.avatarColor} size={sizes.avatarLarge} />
        </StreakRing>
        <View style={styles.who}>
          <Title numberOfLines={1} accessibilityRole="header">
            @{p.username}
          </Title>
          <Label color="text2">
            Level {p.level} · {p.levelName}
          </Label>
          <ProgressBar value={p.levelProgress} label={`Progress to level ${p.level + 1}`} />
          <Caption>
            {p.xpToNext} XP to Level {p.level + 1} · earn XP by trading and posting
          </Caption>
        </View>
      </View>
      <View style={styles.row}>
        <Stat value={String(p.followers)} label="Followers" />
        <Stat value={String(p.following)} label="Following" />
        <Stat value={p.bestRank === null ? '–' : `#${p.bestRank}`} label="Best day" />
      </View>
      <Card style={styles.streak}>
        <Icon name="streak" color="accent" />
        <View style={styles.grow}>
          <Body style={styles.strong}>
            {p.streakDays}-day streak
            {toGo > 0 ? ` · ${toGo} to the gold frame` : ' · gold frame earned'}
          </Body>
          <Caption color="text2">
            {p.streakFreezes > 0
              ? `${plural(p.streakFreezes, 'streak freeze')} saved. It covers a missed day automatically.`
              : 'No streak freeze saved right now.'}
          </Caption>
        </View>
      </Card>
      <View style={styles.section}>
        <Label color="text2">Badges</Label>
        <View style={styles.row}>
          {p.badges.map((badge) => (
            <BadgeTile key={badge.id} badge={badge} />
          ))}
        </View>
      </View>
    </>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value}`}>
      <Num variant="body" style={styles.strong}>
        {value}
      </Num>
      <Caption>{label}</Caption>
    </View>
  );
}

function BadgeTile({ badge }: { badge: Badge }) {
  const { label, earned, progress } = badge;
  const count = progress ? `${progress.done}/${progress.total}` : '–';
  return (
    <View
      style={[styles.badge, earned && styles.badgeOn]}
      accessible
      accessibilityLabel={`${label}, ${earned ? 'earned' : progress ? count : 'not earned yet'}`}
    >
      <View style={[styles.medal, earned && styles.medalOn]}>
        {earned ? (
          <Icon name="done" color="onAccent" size={space[16]} />
        ) : (
          <Num variant="caption" color="text3">
            {count}
          </Num>
        )}
      </View>
      <Caption color={earned ? 'text' : 'text3'} style={styles.center} numberOfLines={2}>
        {label}
      </Caption>
    </View>
  );
}

const styles = StyleSheet.create({
  edit: {
    minWidth: sizes.touch,
    minHeight: sizes.touch,
    alignItems: 'center',
    justifyContent: 'center',
  },
  page: { flexGrow: 1, gap: space[16], paddingHorizontal: space[20], paddingBottom: space[24] },
  top: { flexDirection: 'row', alignItems: 'center', gap: space[16] },
  who: { flex: 1, gap: space[4] },
  row: { flexDirection: 'row', gap: space[8] },
  stat: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: space[8],
    borderRadius: radii.button,
    backgroundColor: colors.surface,
  },
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    padding: space[16],
    borderColor: colors.accentLine,
    backgroundColor: colors.accentTint,
  },
  grow: { flex: 1 },
  strong: { fontFamily: fonts.semibold },
  section: { gap: space[8] },
  badge: {
    flex: 1,
    alignItems: 'center',
    gap: space[8],
    paddingVertical: space[12],
    paddingHorizontal: space[4],
    borderRadius: radii.button,
    borderWidth: sizes.hairline,
    borderColor: colors.line,
  },
  badgeOn: { borderColor: colors.accentLine, backgroundColor: colors.accentTint },
  medal: {
    width: sizes.chip,
    height: sizes.chip,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.raised,
  },
  medalOn: { backgroundColor: colors.accent },
  center: { textAlign: 'center' },
});

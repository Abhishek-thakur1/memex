import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSession } from '@/features/auth/session';
import { colors, fonts, radii, sizes, space } from '@/theme';
import { Body, Icon, Label, PressableScale } from '@/ui';

type Props = { streakDays: number; streakFreezes: number; unread: boolean };

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function HomeHeader({ streakDays, streakFreezes, unread }: Props) {
  const user = useSession();
  return (
    <View style={styles.header}>
      <PressableScale
        accessibilityLabel="Your profile"
        style={styles.avatar}
        onPress={() => router.push('/profile')}
        // Development builds: long press opens the style guide.
        onLongPress={__DEV__ ? () => router.push('/dev/ui') : undefined}
      >
        <Body style={styles.initial}>{(user?.username?.[0] ?? '?').toUpperCase()}</Body>
      </PressableScale>
      <View style={styles.streak}>
        <Icon name="streak" color="accent" size={space[16]} />
        <Label>
          {plural(streakDays, 'day')}
          <Label color="text3"> · {plural(streakFreezes, 'freeze')}</Label>
        </Label>
      </View>
      <PressableScale
        accessibilityLabel={unread ? 'Activity, new items' : 'Activity'}
        style={styles.bell}
        onPress={() => router.push('/activity')}
      >
        <Icon name="bell" size={space[24]} />
        {unread && <View style={styles.unread} />}
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    paddingLeft: space[20],
    paddingRight: space[12],
    paddingVertical: space[12],
  },
  avatar: {
    width: sizes.touch,
    height: sizes.touch,
    borderRadius: radii.pill,
    borderWidth: sizes.stroke,
    borderColor: colors.accent,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: { fontFamily: fonts.bold },
  streak: {
    height: sizes.chip,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    paddingHorizontal: space[12],
    borderRadius: radii.chip,
    backgroundColor: colors.surface,
    borderWidth: sizes.hairline,
    borderColor: colors.line,
  },
  bell: {
    width: sizes.touch,
    height: sizes.touch,
    marginLeft: 'auto',
    alignItems: 'center',
    justifyContent: 'center',
  },
  unread: {
    position: 'absolute',
    top: space[12],
    right: space[12],
    width: sizes.dot,
    height: sizes.dot,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
  },
});

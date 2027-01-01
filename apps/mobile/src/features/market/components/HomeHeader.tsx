import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSession } from '@/features/auth/session';
import { colors, fonts, radii, sizes, space } from '@/theme';
import { Body, Icon, PressableScale } from '@/ui';

/** The streak and the bell's dot join it with bricks 6 and 7. */
export function HomeHeader() {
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
      <PressableScale
        accessibilityLabel="Activity"
        style={styles.bell}
        onPress={() => router.push('/activity')}
      >
        <Icon name="bell" size={space[24]} />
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
  bell: {
    width: sizes.touch,
    height: sizes.touch,
    marginLeft: 'auto',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

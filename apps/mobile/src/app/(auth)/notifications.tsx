import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import type { NotificationPrefs } from '@memex/shared';
import { Logo } from '@/features/auth/components/Logo';
import { StepBar } from '@/features/auth/components/StepBar';
import { useSavePrefs } from '@/features/settings/hooks';
import { askForNotifications } from '@/features/settings/permission';
import { PrefToggles } from '@/features/settings/PrefToggles';
import { colors, fonts, memeTiles, radii, sizes, space } from '@/theme';
import { Body, Button, Caption, Card, Display, FormScreen, Label } from '@/ui';

const DEFAULTS: NotificationPrefs = { holdingsMove: true, listingResult: true, dailyBonus: false };

export default function NotificationsScreen() {
  const [prefs, setPrefs] = useState(DEFAULTS);
  const [asking, setAsking] = useState(false);
  const save = useSavePrefs();
  const next = () => router.replace('/welcome');

  const allow = async () => {
    setAsking(true);
    await askForNotifications();
    // Not worth holding anyone up for: they can change these in Profile.
    save.mutate(prefs);
    next();
  };

  return (
    <FormScreen
      header={<StepBar step={3} />}
      footer={
        <>
          <Button label="Allow notifications" busy={asking} onPress={allow} />
          <Button label="Not now" variant="secondary" disabled={asking} onPress={next} />
        </>
      }
    >
      <View
        style={styles.preview}
        accessible
        accessibilityLabel="Examples: Placement vs CGPA is up 12%. Your meme is listed."
      >
        <View style={styles.behind} />
        <Card style={styles.push}>
          <Logo size={sizes.avatar} />
          <View style={styles.grow}>
            <View style={styles.spread}>
              <Caption>MemeX</Caption>
              <Caption>now</Caption>
            </View>
            <Body style={styles.strong}>Placement vs CGPA is up 12% ▲</Body>
            <Caption color="text2">You hold 80 shares. Tap to see the chart.</Caption>
          </View>
        </Card>
        <Card style={styles.push}>
          <View style={styles.tile} />
          <Label style={styles.grow}>
            Your meme is listed. <Caption color="text2">Trading starts now.</Caption>
          </Label>
        </Card>
      </View>
      <View style={styles.title}>
        <Display accessibilityRole="header">Know when your memes move</Display>
        <Body color="text2">
          Only what’s useful. No spam, no “come back” nagging. Change it any time in Profile.
        </Body>
      </View>
      <PrefToggles value={prefs} onChange={setPrefs} />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  preview: { gap: space[12], paddingTop: space[16] },
  behind: {
    position: 'absolute',
    top: 0,
    left: space[16],
    right: space[16],
    height: sizes.touch,
    borderRadius: radii.card,
    backgroundColor: colors.surface,
  },
  push: { flexDirection: 'row', alignItems: 'center', gap: space[12], padding: space[16] },
  grow: { flex: 1 },
  spread: { flexDirection: 'row', justifyContent: 'space-between' },
  strong: { fontFamily: fonts.semibold },
  tile: {
    width: sizes.tile,
    height: sizes.tile,
    borderRadius: space[8],
    backgroundColor: memeTiles[4],
  },
  title: { gap: space[8] },
});

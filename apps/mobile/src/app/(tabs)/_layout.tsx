import { useState } from 'react';
import { Redirect, Tabs } from 'expo-router';
import { hasSeenOnboarding } from '@/features/onboarding/seen';
import { colors } from '@/theme';
import { TabBar } from '@/ui';

export default function TabsLayout() {
  // First launch only. TODO(brick-1): once there are sessions, signed-out people go to sign-in.
  const [seen] = useState(hasSeenOnboarding);
  if (!seen) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.ink } }}
    >
      <Tabs.Screen name="index" options={{ title: 'Market' }} />
      <Tabs.Screen name="swipe" options={{ title: 'Swipe' }} />
      <Tabs.Screen name="leaderboard" options={{ title: 'Leaders' }} />
      <Tabs.Screen name="portfolio" options={{ title: 'Portfolio' }} />
    </Tabs>
  );
}

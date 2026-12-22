import { Tabs } from 'expo-router';
import { colors } from '@/src/theme';
import { TabBar } from '@/src/ui';

export default function TabsLayout() {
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

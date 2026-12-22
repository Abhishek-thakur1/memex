import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, type Tabs } from 'expo-router';
import { colors, radii, sizes, space } from '@/src/theme';
import { haptics } from './haptics';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';
import { Caption } from './Text';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const TABS: Record<string, { label: string; icon: IconName }> = {
  index: { label: 'Market', icon: 'market' },
  swipe: { label: 'Swipe', icon: 'swipe' },
  leaderboard: { label: 'Leaders', icon: 'leaders' },
  portfolio: { label: 'Portfolio', icon: 'portfolio' },
};

/** Two tabs, the + button that lists a new meme, two tabs. */
export function TabBar({ state, emitter, navigateToTab, insets }: TabBarProps) {
  const tabs = state.routes.map((route, i) => {
    const tab = TABS[route.name];
    if (!tab) return null;
    const focused = state.index === i;
    return (
      <PressableScale
        key={route.key}
        accessibilityRole="tab"
        accessibilityLabel={tab.label}
        accessibilityState={{ selected: focused }}
        style={styles.tab}
        onPress={() => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (focused || event.defaultPrevented) return;
          haptics.selection();
          navigateToTab(route.key);
        }}
      >
        <Icon name={tab.icon} color={focused ? 'text' : 'text3'} />
        <Caption color={focused ? 'text' : 'text3'}>{tab.label}</Caption>
        <View style={[styles.marker, focused && styles.markerOn]} />
      </PressableScale>
    );
  });

  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom }]} accessibilityRole="tablist">
      {tabs.slice(0, 2)}
      <View style={styles.tab}>
        <PressableScale
          accessibilityLabel="IPO a meme"
          style={styles.add}
          onPress={() => {
            haptics.confirm();
            router.push('/upload');
          }}
        >
          <Icon name="add" color="onAccent" size={space[24]} />
        </PressableScale>
      </View>
      {tabs.slice(2)}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.ink,
    borderTopWidth: sizes.hairline,
    borderTopColor: colors.line,
  },
  tab: {
    flex: 1,
    height: sizes.tabBar,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[4],
  },
  marker: { width: space[16], height: sizes.stroke, borderRadius: radii.pill },
  markerOn: { backgroundColor: colors.accent },
  add: {
    width: sizes.button,
    height: sizes.button,
    borderRadius: radii.button,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

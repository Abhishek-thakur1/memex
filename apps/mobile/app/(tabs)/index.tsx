import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { Link } from 'expo-router';
import { colors, radii, sizes, space, tabular, type } from '@/src/theme';
import { coins } from '@/src/lib/format';
import { useMemes } from '@/src/features/market/hooks';
import { MemeRow } from '@/src/features/market/components/MemeRow';
import { HealthLine } from '@/src/features/health/components/HealthLine';
import type { MarketTab } from '@/src/features/market/types';

const TABS: { key: MarketTab; label: string }[] = [
  { key: 'trending', label: 'Trending' },
  { key: 'new', label: 'New' },
  { key: 'gainers', label: 'Gainers' },
  { key: 'losers', label: 'Losers' },
];

export default function MarketScreen() {
  const [tab, setTab] = useState<MarketTab>('trending');
  const { data, isLoading, refetch, isRefetching } = useMemes(tab);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.logo}>
          Meme<Text style={{ color: colors.accent }}>X</Text>
        </Text>
        <View style={styles.balance} accessibilityLabel="Coin balance">
          <Text style={styles.balanceText}>{coins(12480.5)}</Text>
        </View>
      </View>
      <HealthLine />

      <View style={styles.tabs} accessibilityRole="tablist">
        {TABS.map((t) => {
          const on = t.key === tab;
          return (
            <Pressable
              key={t.key}
              onPress={() => setTab(t.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={[styles.tab, on && styles.tabOn]}
            >
              <Text style={[styles.tabText, on && { color: colors.ink }]}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {isLoading ? (
        <Text style={styles.muted}>Loading market…</Text>
      ) : (
        <FlashList
          data={data}
          keyExtractor={(m) => m.id}
          renderItem={({ item }) => <MemeRow meme={item} />}
          contentContainerStyle={{ paddingHorizontal: space[20], paddingBottom: space[40] }}
          onRefresh={refetch}
          refreshing={isRefetching}
        />
      )}

      <Link href="/upload" asChild>
        <Pressable style={styles.fab} accessibilityRole="button" accessibilityLabel="IPO a meme">
          <Text style={styles.fabText}>+</Text>
        </Pressable>
      </Link>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: space[20],
    paddingVertical: space[12],
  },
  logo: { color: colors.text, ...type.display },
  balance: {
    height: sizes.touch,
    paddingHorizontal: space[12],
    borderRadius: radii.pill,
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: sizes.hairline,
    borderColor: colors.line,
  },
  balanceText: { ...type.label, ...tabular, color: colors.text },
  tabs: {
    flexDirection: 'row',
    gap: space[8],
    paddingHorizontal: space[20],
    paddingBottom: space[12],
  },
  tab: {
    height: sizes.touch,
    paddingHorizontal: space[12],
    borderRadius: radii.card,
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: sizes.hairline,
    borderColor: colors.line,
  },
  tabOn: { backgroundColor: colors.text, borderColor: colors.text },
  tabText: { color: colors.text2, ...type.label },
  muted: { color: colors.text3, ...type.body, padding: space[20] },
  fab: {
    position: 'absolute',
    right: space[20],
    bottom: space[20],
    width: sizes.button,
    height: sizes.button,
    borderRadius: radii.button,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabText: { color: colors.onAccent, ...type.display },
});

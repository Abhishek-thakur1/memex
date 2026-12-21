import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { Link } from 'expo-router';
import { colors, font, numeric, radius, space } from '@/src/lib/theme';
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
              <Text style={[styles.tabText, on && { color: colors.bg }]}>{t.label}</Text>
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
          contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: 96 }}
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
  screen: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
  },
  logo: { color: colors.text, fontFamily: font.display, fontSize: 26 },
  balance: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  balanceText: { ...numeric, color: colors.text },
  tabs: { flexDirection: 'row', gap: space.sm, paddingHorizontal: space.xl, paddingBottom: 14 },
  tab: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  tabOn: { backgroundColor: colors.text, borderColor: colors.text },
  tabText: { color: colors.textMuted, fontFamily: font.bodySemibold, fontSize: 13 },
  muted: { color: colors.textFaint, fontFamily: font.body, padding: space.xl },
  fab: {
    position: 'absolute',
    right: space.xl,
    bottom: space.xl,
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabText: { color: colors.onAccent, fontFamily: font.bodyBold, fontSize: 28, marginTop: -2 },
});

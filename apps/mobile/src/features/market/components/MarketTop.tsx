import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import type { Portfolio } from '@memex/shared';
import { HoldingCard } from '@/features/portfolio/components/HoldingCard';
import { NetWorth } from '@/features/portfolio/components/NetWorth';
import { fonts, radii, sizes, space } from '@/theme';
import { Body, Button, Card, Entrance, Heading, Label, PressableScale, Skeleton } from '@/ui';
import { FirstTrade } from './FirstTrade';
import { HomeHeader } from './HomeHeader';

function SectionTitle({
  title,
  link,
  onPress,
}: {
  title: string;
  link: string;
  onPress: () => void;
}) {
  return (
    <View style={styles.sectionTitle}>
      <Heading>{title}</Heading>
      <PressableScale
        accessibilityRole="link"
        accessibilityLabel={`${link}, ${title}`}
        style={styles.link}
        onPress={onPress}
      >
        <Label color="text2">{link}</Label>
      </PressableScale>
    </View>
  );
}

function Holdings({ data, entering }: { data: Portfolio; entering: boolean }) {
  return (
    <>
      <SectionTitle
        title="Your holdings"
        link="See all"
        onPress={() => router.navigate('/portfolio')}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.holdings}
      >
        {data.holdings.length === 0 && (
          <Body color="text3">Nothing yet. Buy a meme below to get started.</Body>
        )}
        {data.holdings.map((h, i) => (
          <Entrance key={h.memeId} index={i + 1} enabled={entering}>
            <HoldingCard holding={h} />
          </Entrance>
        ))}
      </ScrollView>
    </>
  );
}

/** Everything above the Trending rows. It scrolls with them as the list's header. */
export function MarketTop({ data, entering }: { data: Portfolio; entering: boolean }) {
  return (
    <View>
      <HomeHeader
        streakDays={data.streakDays}
        streakFreezes={data.streakFreezes}
        unread={data.unreadActivity}
      />
      <NetWorth series={data.netWorth} />
      <Entrance index={0} enabled={entering} style={styles.padded}>
        <Card style={styles.bonus}>
          <Body style={styles.strong}>
            Daily bonus
            <Body color="text3">
              {' '}
              · quests {data.questsDone}/{data.questsTotal}
            </Body>
          </Body>
          {/* Claiming is brick 6: coins are only ever added by the server. */}
          <Button label={`Claim +${data.dailyBonus}`} compact />
        </Card>
      </Entrance>
      {data.hasTraded ? (
        <Holdings data={data} entering={entering} />
      ) : (
        <Entrance index={1} enabled={entering} style={styles.padded}>
          <FirstTrade />
        </Entrance>
      )}
      <SectionTitle
        title="Trending now"
        link="Swipe all"
        onPress={() => router.navigate('/swipe')}
      />
    </View>
  );
}

export function MarketSkeleton() {
  return (
    <View style={styles.skeleton}>
      <Skeleton width="60%" height={sizes.touch} />
      <Skeleton width="50%" height={sizes.button} />
      <Skeleton height={sizes.chart} />
      <Skeleton height={sizes.tabBar} radius={radii.card} />
      <Skeleton width="40%" height={space[24]} />
      <Skeleton height={sizes.thumb} />
      <Skeleton height={sizes.thumb} />
      <Skeleton height={sizes.thumb} />
    </View>
  );
}

const styles = StyleSheet.create({
  padded: { paddingHorizontal: space[20], paddingTop: space[16] },
  bonus: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: space[4],
    paddingLeft: space[16],
    paddingRight: space[8],
  },
  strong: { fontFamily: fonts.semibold },
  sectionTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space[20],
    paddingTop: space[12],
  },
  link: { minHeight: sizes.touch, justifyContent: 'center' },
  holdings: { gap: space[12], paddingHorizontal: space[20] },
  skeleton: { padding: space[20], gap: space[20] },
});

import { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { useListing } from '@/features/listing/hooks';
import { colors, fonts, radii, sizes, space } from '@/theme';
import {
  Body,
  Button,
  Caption,
  Card,
  Display,
  Entrance,
  ErrorState,
  FormScreen,
  haptics,
  Header,
  Icon,
} from '@/ui';

type StepState = 'done' | 'now' | 'waiting' | 'failed';

function Step({ state, label, note }: { state: StepState; label: string; note?: string }) {
  const said = { done: 'done', now: 'in progress', waiting: 'not started', failed: 'failed' };
  return (
    <View style={styles.step} accessible accessibilityLabel={`${label}, ${said[state]}`}>
      <View
        style={[styles.mark, state === 'done' && styles.done, state === 'failed' && styles.bad]}
      >
        {state === 'now' && <ActivityIndicator size="small" color={colors.accent} />}
        {state === 'done' && <Icon name="done" color="onAccent" size={space[16]} />}
        {state === 'failed' && <Icon name="close" color="ink" size={space[16]} />}
      </View>
      <View style={styles.grow}>
        <Body color={state === 'waiting' ? 'text3' : 'text'} style={styles.strong}>
          {label}
        </Body>
        {note !== undefined && <Caption>{note}</Caption>}
      </View>
    </View>
  );
}

export default function ListingScreen() {
  const { id, uri } = useLocalSearchParams<{ id: string; uri?: string }>();
  const { data, isError, isFetching, refetch } = useListing(id);
  const status = data?.status ?? 'checking';

  const told = useRef(false);
  useEffect(() => {
    if (status !== 'listed' || told.current) return;
    told.current = true;
    haptics.success();
  }, [status]);

  const title = {
    checking: 'Checking your meme',
    listed: 'You’re listed!',
    rejected: 'Not this one',
  }[status];
  const note = {
    checking: 'This usually takes a few seconds. You can leave: we’ll keep going.',
    listed: 'Trading starts now, at 10.00 coins a share.',
    rejected: data?.reason ?? 'It didn’t pass the safety check.',
  }[status];
  const memeId = data?.memeId;

  if (!data && isError) {
    return (
      <FormScreen header={<Header close />}>
        <ErrorState what="your listing" onRetry={() => void refetch()} busy={isFetching} />
      </FormScreen>
    );
  }

  return (
    <FormScreen
      header={<Header close />}
      footer={
        status === 'listed' && memeId ? (
          <Entrance index={0} style={styles.buttons}>
            <Button
              label="See your meme"
              onPress={() => router.replace({ pathname: '/meme/[id]', params: { id: memeId } })}
            />
          </Entrance>
        ) : status === 'rejected' ? (
          <Entrance index={0} style={styles.buttons}>
            <Button label="Try another meme" onPress={() => router.replace('/upload')} />
            <Button
              label="Read the community rules"
              variant="secondary"
              onPress={() => router.push('/legal/guidelines')}
            />
          </Entrance>
        ) : undefined
      }
    >
      {uri !== undefined && (
        <Image
          source={{ uri }}
          contentFit="cover"
          style={styles.image}
          accessibilityLabel="Your meme"
        />
      )}
      <View style={styles.title} accessibilityLiveRegion="polite">
        <Display style={styles.center} accessibilityRole="header">
          {title}
        </Display>
        <Body color="text2" style={styles.center}>
          {note}
        </Body>
      </View>
      <Card style={styles.steps}>
        <Step state="done" label="Uploaded" />
        <Step
          state={{ checking: 'now', listed: 'done', rejected: 'failed' }[status] as StepState}
          label="Safety check"
          note="Hateful, sexual or violent memes never get listed"
        />
        <Step state={status === 'listed' ? 'done' : 'waiting'} label="Listed" />
      </Card>
      {isError && (
        <Caption color="warn" style={styles.center}>
          Connection trouble. Still trying.
        </Caption>
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  image: {
    alignSelf: 'center',
    width: sizes.chart,
    height: sizes.chart,
    borderRadius: radii.card,
    backgroundColor: colors.surface,
  },
  title: { gap: space[8] },
  center: { textAlign: 'center' },
  steps: { gap: space[20], padding: space[20] },
  step: { flexDirection: 'row', alignItems: 'center', gap: space[12] },
  mark: {
    width: sizes.tile,
    height: sizes.tile,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.raised,
  },
  done: { backgroundColor: colors.accent },
  bad: { backgroundColor: colors.warn },
  grow: { flex: 1 },
  strong: { fontFamily: fonts.semibold },
  buttons: { gap: space[12] },
});

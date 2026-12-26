import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import type { AvatarColor } from '@memex/shared';
import { ProfileFields } from '@/features/auth/components/ProfileFields';
import { StepBar } from '@/features/auth/components/StepBar';
import { useNameCheck, useSetupProfile } from '@/features/auth/hooks';
import { sizes, space } from '@/theme';
import { Body, Button, Caption, CheckCard, Display, FormScreen, Label, PressableScale } from '@/ui';

export default function SetupProfileScreen() {
  const [name, setName] = useState('');
  const [color, setColor] = useState<AvatarColor>('violet');
  const [adult, setAdult] = useState(false);
  const [terms, setTerms] = useState(false);
  const check = useNameCheck(name);
  const setup = useSetupProfile();
  const ready = check.answer?.available === true && adult && terms;

  return (
    <FormScreen
      header={<StepBar step={2} />}
      footer={
        <>
          {setup.isError && (
            <Caption color="loss" style={styles.center}>
              {setup.error.message} Try again.
            </Caption>
          )}
          <Button
            label={setup.isPending ? 'Saving…' : 'Continue'}
            disabled={!ready}
            busy={setup.isPending}
            onPress={() =>
              setup.mutate(
                { username: name, avatarColor: color, isAdult: true, acceptedTerms: true },
                { onSuccess: () => router.replace('/notifications') },
              )
            }
          />
        </>
      }
    >
      <View style={styles.title}>
        <Display accessibilityRole="header">Pick your trader name</Display>
        <Body color="text2">It shows on the leaderboard and on memes you post.</Body>
      </View>
      <ProfileFields name={name} onName={setName} color={color} onColor={setColor} check={check} />
      <View style={styles.cards}>
        <CheckCard
          label="I’m 18 or older"
          note="MemeX is for adults only."
          checked={adult}
          onChange={setAdult}
        />
        <CheckCard
          label="I agree to the Terms"
          note="Zero tolerance for hateful, sexual or violent memes. Coins are virtual and have no cash value."
          checked={terms}
          onChange={setTerms}
        />
        <PressableScale
          accessibilityRole="link"
          style={styles.read}
          onPress={() => router.push('/legal/terms')}
        >
          <Label color="accent">Read the Terms</Label>
        </PressableScale>
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  title: { gap: space[8] },
  cards: { gap: space[12] },
  center: { textAlign: 'center' },
  read: { alignSelf: 'flex-start', minHeight: sizes.touch, justifyContent: 'center' },
});

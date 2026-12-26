import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useDeleteAccount } from '@/features/settings/hooks';
import { colors, radii, sizes, space } from '@/theme';
import { Body, Button, Caption, Card, CheckCard, FormScreen, goBack, Header, Title } from '@/ui';

// TODO(brick-5): check this list against what the server really deletes, and keeps, and for how long.
const GONE = [
  'Your email, trader name and avatar',
  'Your coins, shares and trade history',
  'Your streak, level, badges and place on the leaderboard',
  'Your followers, and everyone you follow or blocked',
  'The memes you posted. They stop trading.',
];

export default function DeleteAccountScreen() {
  const [sure, setSure] = useState(false);
  const remove = useDeleteAccount();
  return (
    <FormScreen
      header={<Header title="Delete account" />}
      footer={
        <>
          {remove.isError && (
            <Caption color="loss" style={styles.center} accessibilityLiveRegion="polite">
              {remove.error.message} Nothing was deleted.
            </Caption>
          )}
          <Button
            label={remove.isPending ? 'Deleting…' : 'Delete my account'}
            variant="danger"
            disabled={!sure}
            busy={remove.isPending}
            onPress={() => remove.mutate()}
          />
          <Button
            label="Keep my account"
            variant="secondary"
            disabled={remove.isPending}
            onPress={goBack}
          />
        </>
      }
    >
      <View style={styles.section}>
        <Title accessibilityRole="header">This can’t be undone</Title>
        <Body color="text2">Deleting your account removes all of this for good:</Body>
      </View>
      <Card style={styles.list}>
        {GONE.map((line) => (
          <View key={line} style={styles.line}>
            <View style={styles.dot} />
            <Body style={styles.grow}>{line}</Body>
          </View>
        ))}
      </Card>
      <Body color="text2">
        Coins are virtual, so there is nothing to pay out. You can join again with the same email,
        starting from the beginning.
      </Body>
      <CheckCard
        label="I understand"
        note="My account and everything in it will be deleted."
        checked={sure}
        onChange={setSure}
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  section: { gap: space[8] },
  list: { gap: space[12], padding: space[16] },
  line: { flexDirection: 'row', alignItems: 'center', gap: space[12] },
  dot: {
    width: sizes.dot,
    height: sizes.dot,
    borderRadius: radii.pill,
    backgroundColor: colors.loss,
  },
  grow: { flex: 1 },
  center: { textAlign: 'center' },
});

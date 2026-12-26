import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ReportReason } from '@memex/shared';
import { space } from '@/theme';
import { Body, BottomSheet, Button, PickChip, Title, useCloseSheet } from '@/ui';
import { useReport } from '../hooks';

const REASONS: { key: ReportReason; label: string }[] = [
  { key: 'hateful', label: 'Hateful' },
  { key: 'sexual', label: 'Sexual' },
  { key: 'violent', label: 'Violent' },
  { key: 'real_person', label: 'Shows a real person' },
  { key: 'copyright', label: 'Copyright or logo' },
  { key: 'spam', label: 'Spam' },
];

export function ReportSheet({ memeId, onClosed }: { memeId: string; onClosed: () => void }) {
  return (
    <BottomSheet label="Report this meme" onClosed={onClosed}>
      <Contents memeId={memeId} />
    </BottomSheet>
  );
}

function Contents({ memeId }: { memeId: string }) {
  const [reason, setReason] = useState<ReportReason | null>(null);
  const report = useReport(memeId);
  const close = useCloseSheet();

  if (report.isSuccess) {
    return (
      <>
        <Title accessibilityRole="header">Thanks for the report</Title>
        <Body color="text2">We’ll look at this meme. The creator won’t know it was you.</Body>
        <Button label="Done" onPress={close} />
      </>
    );
  }
  return (
    <>
      <View style={styles.title}>
        <Title accessibilityRole="header">Report this meme</Title>
        <Body color="text2">What’s wrong with it?</Body>
      </View>
      <View style={styles.reasons} accessibilityRole="radiogroup">
        {REASONS.map(({ key, label }) => (
          <PickChip
            key={key}
            label={label}
            selected={reason === key}
            onPress={() => setReason(key)}
          />
        ))}
      </View>
      {report.isError && <Body color="loss">{report.error.message} Try again.</Body>}
      <Button
        label={report.isPending ? 'Sending…' : 'Send report'}
        disabled={reason === null}
        busy={report.isPending}
        onPress={() => reason && report.mutate(reason)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  title: { gap: space[4] },
  reasons: { flexDirection: 'row', flexWrap: 'wrap', gap: space[8] },
});

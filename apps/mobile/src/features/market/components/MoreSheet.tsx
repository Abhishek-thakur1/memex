import { useState } from 'react';
import { Share, StyleSheet } from 'react-native';
import { colors, sizes, space } from '@/theme';
import {
  Body,
  BottomSheet,
  Button,
  Icon,
  PressableScale,
  Title,
  useCloseSheet,
  type IconName,
} from '@/ui';
import { useSetBlocked } from '@/features/settings/hooks';
import { pct } from '@/lib/format';

type Props = {
  caption: string;
  creatorName: string;
  change: number;
  mine: boolean;
  onBlocked: () => void;
  onClosed: () => void;
};

/** The ⋯ menu: share, and block the creator. */
export function MoreSheet(props: Props) {
  return (
    <BottomSheet label="More" onClosed={props.onClosed}>
      <Contents {...props} />
    </BottomSheet>
  );
}

function Row({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <PressableScale style={styles.row} onPress={onPress}>
      <Icon name={icon} color="text2" />
      <Body>{label}</Body>
    </PressableScale>
  );
}

function Contents({ caption, creatorName, change, mine, onBlocked }: Props) {
  const [confirming, setConfirming] = useState(false);
  const block = useSetBlocked();
  const close = useCloseSheet();

  if (confirming) {
    return (
      <>
        <Title accessibilityRole="header">Block @{creatorName}?</Title>
        <Body color="text2">
          You won’t see their memes in your lists. Shares you own stay in your portfolio. They
          aren’t told, and you can undo it in Profile.
        </Body>
        {block.isError && <Body color="loss">{block.error.message} Try again.</Body>}
        <Button
          label={block.isPending ? 'Blocking…' : `Block @${creatorName}`}
          variant="light"
          busy={block.isPending}
          onPress={() =>
            block.mutate({ username: creatorName, blocked: true }, { onSuccess: onBlocked })
          }
        />
        <Button label="Cancel" variant="secondary" disabled={block.isPending} onPress={close} />
      </>
    );
  }
  return (
    <>
      <Row
        icon="share"
        label="Share"
        onPress={() => {
          close();
          Share.share({ message: `“${caption}” on MemeX: ${pct(change)} today.` }).catch(() => {});
        }}
      />
      {!mine && (
        <Row icon="block" label={`Block @${creatorName}`} onPress={() => setConfirming(true)} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: sizes.field,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    borderBottomWidth: sizes.hairline,
    borderBottomColor: colors.line,
  },
});

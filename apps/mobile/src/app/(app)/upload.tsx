import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { CAPTION_MAX, TAGS_MAX, type MemeTag } from '@memex/shared';
import { ImageField } from '@/features/listing/components/ImageField';
import { useAllowance, useCreateListing, usePickImage } from '@/features/listing/hooks';
import { coins } from '@/lib/format';
import { fonts, space } from '@/theme';
import {
  Body,
  Button,
  Caption,
  Card,
  FormScreen,
  Header,
  Label,
  PickChip,
  Skeleton,
  TextField,
} from '@/ui';

const TAGS: { key: MemeTag; label: string }[] = [
  { key: 'cricket', label: 'Cricket' },
  { key: 'bollywood', label: 'Bollywood' },
  { key: 'dalal_street', label: 'Dalal Street' },
  { key: 'tech', label: 'Tech' },
  { key: 'college_life', label: 'College life' },
];

export default function UploadScreen() {
  const [uri, setUri] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [tags, setTags] = useState<MemeTag[]>([]);
  const allowance = useAllowance();
  const picker = usePickImage();
  const create = useCreateListing();
  const none = allowance.data?.left === 0;

  const pick = (from: 'gallery' | 'camera') =>
    picker.mutate(from, {
      onSuccess: (result) => {
        if (result.kind === 'picked') setUri(result.uri);
      },
    });

  const toggle = (tag: MemeTag) =>
    setTags((now) => (now.includes(tag) ? now.filter((t) => t !== tag) : [...now, tag]));

  let label = 'List it';
  if (none) label = 'No listings left today';
  else if (!uri) label = 'Choose an image first';
  else if (!caption.trim()) label = 'Add a caption';
  else if (create.isPending) label = 'Uploading…';

  const submit = () => {
    if (!uri) return;
    create.mutate(
      { uri, caption: caption.trim(), tags },
      {
        onSuccess: ({ id }) => router.replace({ pathname: '/listing/[id]', params: { id, uri } }),
      },
    );
  };

  return (
    <FormScreen
      header={
        <Header
          title="IPO a meme"
          close
          right={
            allowance.data && (
              <Caption style={styles.left}>
                {allowance.data.left} of {allowance.data.perDay} left today
              </Caption>
            )
          }
        />
      }
      footer={
        <>
          {create.isError && (
            <Caption color="loss" style={styles.center} accessibilityLiveRegion="polite">
              {create.error.message}
            </Caption>
          )}
          <Button
            label={label}
            disabled={none || !uri || !caption.trim()}
            busy={create.isPending || allowance.isPending}
            onPress={submit}
          />
        </>
      }
    >
      <ImageField uri={uri} busy={picker.isPending} onPick={pick} />
      {picker.data?.kind === 'denied' && (
        <Caption color="warn">
          MemeX can’t use the camera. Allow it in your phone’s settings, or pick from the gallery.
        </Caption>
      )}
      {picker.isError && <Caption color="loss">That picture didn’t open. Try another one.</Caption>}
      <TextField
        label="Caption"
        counter={`${caption.length}/${CAPTION_MAX}`}
        placeholder="What’s the joke?"
        value={caption}
        onChangeText={setCaption}
        maxLength={CAPTION_MAX}
        multiline
      />
      <View style={styles.section}>
        <Label color="text2">Tags · up to {TAGS_MAX}</Label>
        <View style={styles.tags}>
          {TAGS.map(({ key, label: name }) => (
            <PickChip
              key={key}
              label={name}
              multiple
              selected={tags.includes(key)}
              disabled={!tags.includes(key) && tags.length >= TAGS_MAX}
              onPress={() => toggle(key)}
            />
          ))}
        </View>
      </View>
      {allowance.isError ? (
        <Card style={styles.rules}>
          <Caption color="loss">Couldn’t check how many listings you have left.</Caption>
          <Button
            label="Try again"
            variant="secondary"
            compact
            busy={allowance.isFetching}
            onPress={() => void allowance.refetch()}
          />
        </Card>
      ) : allowance.data ? (
        <Card style={styles.rules}>
          <Body color="text2">
            Lists at <Body style={styles.strong}>{coins(allowance.data.listPrice)} coins</Body>{' '}
            after a safety check. No real people, logos, copyrighted characters or personal info.
          </Body>
        </Card>
      ) : (
        <Skeleton height={space[40] * 2} />
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  left: { paddingRight: space[12] },
  center: { textAlign: 'center' },
  section: { gap: space[8] },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: space[8] },
  rules: { gap: space[8], padding: space[16] },
  strong: { fontFamily: fonts.semibold },
});

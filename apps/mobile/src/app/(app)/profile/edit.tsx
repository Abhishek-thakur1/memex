import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Redirect } from 'expo-router';
import type { User } from '@memex/shared';
import { ProfileFields } from '@/features/auth/components/ProfileFields';
import { useNameCheck } from '@/features/auth/hooks';
import { useSession } from '@/features/auth/session';
import { useUpdateProfile } from '@/features/profile/hooks';
import { Button, Caption, FormScreen, goBack, Header } from '@/ui';

export default function EditProfileScreen() {
  const user = useSession();
  if (!user) return <Redirect href="/sign-in" />;
  return <Edit user={user} />;
}

function Edit({ user }: { user: User }) {
  const [name, setName] = useState(user.username ?? '');
  const [color, setColor] = useState(user.avatarColor);
  const check = useNameCheck(name);
  const update = useUpdateProfile();
  const changed = name !== user.username || color !== user.avatarColor;

  return (
    <FormScreen
      header={<Header title="Edit profile" />}
      footer={
        <>
          {update.isError && (
            <Caption color="loss" style={styles.center}>
              {update.error.message} Try again.
            </Caption>
          )}
          <Button
            label={update.isPending ? 'Saving…' : 'Save'}
            disabled={!changed || check.answer?.available !== true}
            busy={update.isPending}
            onPress={() =>
              update.mutate({ username: name, avatarColor: color }, { onSuccess: goBack })
            }
          />
        </>
      }
    >
      <ProfileFields name={name} onName={setName} color={color} onColor={setColor} check={check} />
    </FormScreen>
  );
}

const styles = StyleSheet.create({ center: { textAlign: 'center' } });

import { StyleSheet, View } from 'react-native';
import { useBlocked, useSetBlocked } from '@/features/settings/hooks';
import { colors, sizes, space } from '@/theme';
import {
  Avatar,
  Body,
  Button,
  Caption,
  ErrorState,
  FormScreen,
  Header,
  Skeleton,
  StateView,
} from '@/ui';

export default function BlockedUsersScreen() {
  const { data, isError, isFetching, refetch } = useBlocked();
  const unblock = useSetBlocked();
  const busy = unblock.isPending ? unblock.variables.username : undefined;

  return (
    <FormScreen header={<Header title="Blocked users" />}>
      {data ? (
        data.length === 0 ? (
          <StateView
            icon="block"
            title="Nobody blocked"
            note="Block someone from the ⋯ menu on their meme, and you won’t see their memes."
          />
        ) : (
          <View>
            {data.map(({ username, avatarColor }) => (
              <View key={username} style={styles.row}>
                <Avatar name={username} color={avatarColor} />
                <Body numberOfLines={1} style={styles.grow}>
                  @{username}
                </Body>
                <Button
                  label={busy === username ? 'Unblocking…' : 'Unblock'}
                  accessibilityLabel={`Unblock ${username}`}
                  variant="secondary"
                  compact
                  busy={unblock.isPending}
                  onPress={() => unblock.mutate({ username, blocked: false })}
                />
              </View>
            ))}
          </View>
        )
      ) : isError ? (
        <ErrorState what="your blocked users" onRetry={() => void refetch()} busy={isFetching} />
      ) : (
        <>
          <Skeleton height={sizes.field} />
          <Skeleton height={sizes.field} />
        </>
      )}
      {unblock.isError && <Caption color="loss">{unblock.error.message} Try again.</Caption>}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    paddingVertical: space[12],
    borderBottomWidth: sizes.hairline,
    borderBottomColor: colors.line,
  },
  grow: { flex: 1 },
});

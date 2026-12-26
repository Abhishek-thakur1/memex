import { usePrefs, useSavePrefs } from '@/features/settings/hooks';
import { PrefToggles } from '@/features/settings/PrefToggles';
import { radii, sizes } from '@/theme';
import { Caption, ErrorState, FormScreen, Header, Skeleton } from '@/ui';

export default function NotificationSettingsScreen() {
  const { data, isError, isFetching, refetch } = usePrefs();
  const save = useSavePrefs();
  return (
    <FormScreen header={<Header title="Notifications" />}>
      {data ? (
        <PrefToggles value={data} onChange={(next) => save.mutate(next)} />
      ) : isError ? (
        <ErrorState what="your settings" onRetry={() => void refetch()} busy={isFetching} />
      ) : (
        <Skeleton height={3 * sizes.codeBox} radius={radii.card} />
      )}
      {save.isError && (
        <Caption color="loss" accessibilityLiveRegion="polite">
          That didn’t save, so the switch went back. Try again.
        </Caption>
      )}
      <Caption>Android can also block MemeX’s notifications, in your phone’s settings.</Caption>
    </FormScreen>
  );
}

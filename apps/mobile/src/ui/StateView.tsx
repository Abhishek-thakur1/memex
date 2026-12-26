import { StyleSheet, View } from 'react-native';
import { colors, radii, sizes, space } from '@/theme';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { Body, Heading } from './Text';

type Props = {
  icon?: IconName;
  title: string;
  note?: string;
  action?: string;
  onAction?: () => void;
  busy?: boolean;
};

/** What a screen or list shows when there is nothing in it. */
export function StateView({ icon, title, note, action, onAction, busy }: Props) {
  return (
    <View style={styles.box}>
      {icon && (
        <View style={styles.icon}>
          <Icon name={icon} color="accent" size={space[24]} />
        </View>
      )}
      <Heading style={styles.center}>{title}</Heading>
      {note !== undefined && (
        <Body color="text2" style={styles.center}>
          {note}
        </Body>
      )}
      {action !== undefined && (
        <Button label={action} variant="secondary" busy={busy} onPress={onAction} />
      )}
    </View>
  );
}

/** Something failed to load. Always offers another try. */
export function ErrorState({
  what,
  onRetry,
  busy,
}: {
  what: string;
  onRetry: () => void;
  busy?: boolean;
}) {
  return (
    <StateView
      title={`Couldn’t load ${what}`}
      note="Check your connection and try again."
      action={busy ? 'Trying…' : 'Try again'}
      onAction={onRetry}
      busy={busy}
    />
  );
}

const styles = StyleSheet.create({
  box: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[12],
    padding: space[32],
  },
  icon: {
    width: sizes.field,
    height: sizes.field,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.accentTint,
  },
  center: { textAlign: 'center' },
});

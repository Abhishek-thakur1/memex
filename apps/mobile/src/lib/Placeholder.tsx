import { StyleSheet } from 'react-native';
import { space } from '@/src/theme';
import { Body, Display, Screen } from '@/src/ui';

type Props = {
  title: string;
  note: string;
  /** Under a navigation header, which already clears the status bar. */
  underHeader?: boolean;
};

export function Placeholder({ title, note, underHeader = false }: Props) {
  return (
    <Screen edges={underHeader ? [] : undefined} style={styles.screen}>
      <Display>{title}</Display>
      <Body color="text3">{note}</Body>
    </Screen>
  );
}

const styles = StyleSheet.create({ screen: { padding: space[20], gap: space[8] } });

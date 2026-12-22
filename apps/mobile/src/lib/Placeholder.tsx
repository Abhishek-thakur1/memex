import { StyleSheet } from 'react-native';
import { space } from '@/src/theme';
import { Body, Display, Screen } from '@/src/ui';

export function Placeholder({ title, note }: { title: string; note: string }) {
  return (
    <Screen style={styles.screen}>
      <Display>{title}</Display>
      <Body color="text3">{note}</Body>
    </Screen>
  );
}

const styles = StyleSheet.create({ screen: { padding: space[20], gap: space[8] } });

import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, space, type } from '@/src/theme';

export function Placeholder({ title, note }: { title: string; note: string }) {
  return (
    <SafeAreaView style={styles.screen}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.note}>{note}</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink, padding: space[20], gap: space[8] },
  title: { color: colors.text, ...type.display },
  note: { color: colors.text3, ...type.body },
});

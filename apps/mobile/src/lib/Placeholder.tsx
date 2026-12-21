import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, font, space } from './theme';

export function Placeholder({ title, note }: { title: string; note: string }) {
  return (
    <SafeAreaView style={styles.screen}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.note}>{note}</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: space.xl, gap: space.sm },
  title: { color: colors.text, fontFamily: font.display, fontSize: 26 },
  note: { color: colors.textFaint, fontFamily: font.body, fontSize: 14, lineHeight: 20 },
});

import { StyleSheet, Text } from 'react-native';
import { BASE_URL } from '@/src/lib/apiClient';
import { colors, font, space } from '@/src/lib/theme';
import { useHealth } from '../hooks';

const host = BASE_URL.replace(/^https?:\/\//, '').replace(/\/v1\/?$/, '');

/** One small line showing whether the phone can reach the API, e.g. "API ok · db ok · redis ok". */
export function HealthLine() {
  const { data, error, isPending } = useHealth();

  let text: string;
  let color: string = colors.textFaint;
  if (isPending) {
    text = `API: checking ${host}…`;
  } else if (data) {
    text = `API ${data.status} · db ${data.db} · redis ${data.redis} · ${host}`;
    color = data.status === 'ok' ? colors.up : colors.warn;
  } else {
    text = `API unreachable at ${host}${error ? ` (${error.message})` : ''}`;
    color = colors.down;
  }

  return (
    <Text style={[styles.line, { color }]} numberOfLines={1} accessibilityRole="text">
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  line: {
    fontFamily: font.body,
    fontSize: 11,
    paddingHorizontal: space.xl,
    paddingBottom: space.sm,
  },
});

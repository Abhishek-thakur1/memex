import { StyleSheet } from 'react-native';
import { SafeAreaView, type Edge, type SafeAreaViewProps } from 'react-native-safe-area-context';
import { colors } from '@/src/theme';

const TOP: Edge[] = ['top'];

/** Ink background inside the safe area. Tab screens only need the top edge. */
export function Screen({ edges = TOP, style, ...rest }: SafeAreaViewProps) {
  return <SafeAreaView {...rest} edges={edges} style={[styles.screen, style]} />;
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: colors.ink } });

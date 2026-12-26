import { StyleSheet, View, type ViewProps } from 'react-native';
import { useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';
import { colors } from '@/theme';

const TOP: readonly Edge[] = ['top'];

type Props = ViewProps & { edges?: readonly Edge[] };

/**
 * Ink background inside the safe area. Tab screens only need the top edge.
 *
 * Not SafeAreaView: it draws once without its padding and adds it a moment later, which on a slow
 * start leaves the title under the status bar. The hook has the insets from the first render,
 * because Expo Router shows nothing until they are known.
 */
export function Screen({ edges = TOP, style, ...rest }: Props) {
  const insets = useSafeAreaInsets();
  const pad = (edge: Edge) => (edges.includes(edge) ? insets[edge] : 0);
  return (
    <View
      {...rest}
      style={[
        styles.screen,
        {
          paddingTop: pad('top'),
          paddingRight: pad('right'),
          paddingBottom: pad('bottom'),
          paddingLeft: pad('left'),
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: colors.ink } });

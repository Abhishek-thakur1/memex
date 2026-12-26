import type { PropsWithChildren, ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { space } from '@/theme';
import { Screen } from './Screen';

type Props = PropsWithChildren<{
  header?: ReactNode;
  /** Stays at the bottom, above the keyboard when it is open. */
  footer?: ReactNode;
}>;

/** A scrolling page with a pinned button, for anything with text fields. */
export function FormScreen({ header, footer, children }: Props) {
  return (
    <Screen edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        {header}
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
        {footer !== undefined && <View style={styles.footer}>{footer}</View>}
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: space[24], paddingTop: space[16], gap: space[24] },
  footer: {
    gap: space[12],
    paddingHorizontal: space[24],
    paddingTop: space[8],
    paddingBottom: space[16],
  },
});

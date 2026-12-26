import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { LEGAL, type LegalDoc } from '@/features/settings/legal';
import { space } from '@/theme';
import { Body, Caption, FormScreen, Header, Heading, StateView } from '@/ui';

/** Outside the signed-in part of the app: the sign-in screen links here too. */
export default function LegalScreen() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const page = doc in LEGAL ? LEGAL[doc as LegalDoc] : undefined;
  return (
    <FormScreen header={<Header title={page?.title} />}>
      {page ? (
        <>
          <Caption color="warn">Draft. The final text goes in before launch.</Caption>
          {page.sections.map(([heading, body]) => (
            <View key={heading} style={styles.section}>
              <Heading>{heading}</Heading>
              <Body color="text2">{body}</Body>
            </View>
          ))}
        </>
      ) : (
        <StateView title="Page not found" />
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({ section: { gap: space[8] } });

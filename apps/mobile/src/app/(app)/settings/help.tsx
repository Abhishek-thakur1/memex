import { View } from 'react-native';
import { router } from 'expo-router';
import { SettingsRow } from '@/features/profile/SettingsRow';
import { LEGAL, type LegalDoc } from '@/features/settings/legal';
import { Caption, Disclaimer, FormScreen, Header } from '@/ui';

export default function HelpScreen() {
  return (
    <FormScreen header={<Header title="Help, privacy & terms" />}>
      <View>
        {(Object.keys(LEGAL) as LegalDoc[]).map((doc) => (
          <SettingsRow
            key={doc}
            label={LEGAL[doc].title}
            onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc } })}
          />
        ))}
      </View>
      {/* TODO(brick-5): a support address. Google Play needs one on the listing too. */}
      <Caption>A way to contact us is coming before launch.</Caption>
      <Disclaimer />
    </FormScreen>
  );
}

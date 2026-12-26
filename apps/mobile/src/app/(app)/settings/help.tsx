import { Linking, View } from 'react-native';
import { router } from 'expo-router';
import { SettingsRow } from '@/features/profile/SettingsRow';
import { LEGAL, SUPPORT_EMAIL, type LegalDoc } from '@/features/settings/legal';
import { Caption, Disclaimer, FormScreen, Header } from '@/ui';

const writeToSupport = () => Linking.openURL(`mailto:${SUPPORT_EMAIL}`).catch(() => {});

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
        <SettingsRow label="Contact support" onPress={() => void writeToSupport()} />
      </View>
      {/* Shown as well, for phones with no mail app. */}
      <Caption selectable>{SUPPORT_EMAIL}</Caption>
      <Disclaimer />
    </FormScreen>
  );
}

import { useState } from 'react';
import { Redirect, Stack } from 'expo-router';
import { useSession } from '@/features/auth/session';
import { hasSeenOnboarding } from '@/features/onboarding/seen';
import { colors } from '@/theme';

/** The one gate in front of the app. Signing out anywhere lands here and leaves. */
export default function AppLayout() {
  const user = useSession();
  const [seen] = useState(hasSeenOnboarding);
  if (!user) return <Redirect href={seen ? '/sign-in' : '/onboarding'} />;
  if (user.username === null) return <Redirect href="/setup-profile" />;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.ink } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="upload" options={{ presentation: 'modal' }} />
    </Stack>
  );
}

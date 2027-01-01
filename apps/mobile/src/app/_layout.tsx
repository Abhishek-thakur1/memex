import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { onSignedOut, restoreSession } from '@/features/auth/session';
import { ApiError } from '@/lib/apiClient';
import { useAppFocus } from '@/lib/focus';
import { colors } from '@/theme';
import { useAppFonts } from '@/theme/fonts';

// Stay on the splash screen until the fonts are in, so text never jumps between fonts.
SplashScreen.preventAutoHideAsync().catch(() => {});

/** Try once more after a lost connection or a server fault, not when the server said no. */
const retry = (failures: number, error: Error) =>
  failures < 1 && !(error instanceof ApiError && error.status >= 400 && error.status < 500);

export default function RootLayout() {
  const ready = useAppFonts();
  useAppFocus();
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 15_000, retry } } }),
  );

  useEffect(() => {
    void restoreSession();
    // The next person to sign in must not see the last one's data.
    return onSignedOut(() => client.clear());
  }, [client]);

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={client}>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            headerStyle: { backgroundColor: colors.ink },
            headerTintColor: colors.text,
            contentStyle: { backgroundColor: colors.ink },
          }}
        >
          {/* Everything that needs an account. Its layout sends signed-out people away. */}
          <Stack.Screen name="(app)" />
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="dev/ui" options={{ title: 'Style guide', headerShown: true }} />
        </Stack>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

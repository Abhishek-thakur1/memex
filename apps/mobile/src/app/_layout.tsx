import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { colors } from '@/theme';
import { useAppFonts } from '@/theme/fonts';

// Stay on the splash screen until the fonts are in, so text never jumps between fonts.
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const ready = useAppFonts();
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 15_000, retry: 1 } } }),
  );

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
            headerStyle: { backgroundColor: colors.ink },
            headerTintColor: colors.text,
            contentStyle: { backgroundColor: colors.ink },
          }}
        >
          {/* TODO (M1): redirect to (auth) when there is no session */}
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)/sign-in" options={{ headerShown: false }} />
          <Stack.Screen name="meme/[id]" options={{ title: '' }} />
          <Stack.Screen name="upload" options={{ presentation: 'modal', title: 'IPO a meme' }} />
          <Stack.Screen name="profile" options={{ title: '' }} />
          <Stack.Screen name="activity" options={{ title: '' }} />
          <Stack.Screen name="dev/ui" options={{ title: 'Style guide' }} />
        </Stack>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

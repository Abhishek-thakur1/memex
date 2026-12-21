import { useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { colors } from '@/src/lib/theme';
import { useAppFonts } from '@/src/lib/fonts';

export default function RootLayout() {
  useAppFonts();
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 15_000, retry: 1 } } }),
  );

  return (
    <QueryClientProvider client={client}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        {/* TODO (M1): redirect to (auth) when there is no session */}
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="meme/[id]" options={{ title: '' }} />
        <Stack.Screen name="upload" options={{ presentation: 'modal', title: 'IPO a meme' }} />
      </Stack>
    </QueryClientProvider>
  );
}

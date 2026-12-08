import '../../global.css';
import '@/core/i18n';

import {
  Nunito_500Medium,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  Nunito_900Black,
  useFonts,
} from '@expo-google-fonts/nunito';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { Appearance } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { session, useSession } from '@/core/api/api';
import { useTheme } from '@/design/theme';
import { AnimatedSplash } from '@/features/splash/AnimatedSplash';

void SplashScreen.preventAutoHideAsync();
// Loopi is dark only; native controls (switches, keyboard, glass) follow.
Appearance.setColorScheme('dark');

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Nunito_500Medium,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Nunito_900Black,
  });
  const [splashDone, setSplashDone] = useState(false);
  const { status } = useSession();
  const { colors } = useTheme();

  useEffect(() => {
    void session.restore();
  }, []);

  const ready = (fontsLoaded || fontError !== null) && status !== 'loading';
  // The native splash stays until the animated one can take over.
  const onSplashLayout = useCallback(() => {
    void SplashScreen.hideAsync();
  }, []);
  const finishSplash = useCallback(() => setSplashDone(true), []);

  if (!fontsLoaded && !fontError) return null;

  const signedIn = status === 'signedIn' || status === 'guest';
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar style="light" />
          {ready ? (
            <Stack
              screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}
            >
              <Stack.Protected guard={signedIn}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="place-search" options={{ presentation: 'modal' }} />
                <Stack.Screen name="pick-on-map" options={{ presentation: 'fullScreenModal' }} />
                <Stack.Screen name="data-sources" />
                <Stack.Screen name="checkout" options={{ presentation: 'modal' }} />
                <Stack.Screen name="active-ticket" options={{ presentation: 'fullScreenModal' }} />
              </Stack.Protected>
              <Stack.Protected guard={!signedIn}>
                <Stack.Screen name="(auth)" />
              </Stack.Protected>
            </Stack>
          ) : null}
          {!splashDone || !ready ? (
            <AnimatedSplash onDone={finishSplash} onLayout={onSplashLayout} />
          ) : null}
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

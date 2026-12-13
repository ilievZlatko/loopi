import '../../global.css';
import '@/core/i18n';
import '@/features/trip/setup';

import {
  Inter_300Light,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Nunito_900Black } from '@expo-google-fonts/nunito';
import { QueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { session, useSession } from '@/core/api/api';
import { offlinePersistOptions } from '@/core/api/offline-cache';
import { loadPreferences } from '@/core/preferences';
import { useTheme } from '@/design/theme';
import { usePanes } from '@/features/shell/panes';
import { PanelLayout, panelOptions } from '@/features/shell/PanelLayout';
import { AnimatedSplash } from '@/features/splash/AnimatedSplash';

void SplashScreen.preventAutoHideAsync();

/** Screens that open in the right panel on the open Duo; the rest keep the whole screen. */
const PANEL_ROUTES = new Set([
  'place-search',
  'data-sources',
  'checkout',
  'share',
  'profile-edit',
  'places/index',
  'places/edit',
  'places/search',
  'history/index',
  'history/[id]',
  'payment-methods',
  'claim/index',
  'claim/[code]',
]);

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_300Light,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    // The wordmark only.
    Nunito_900Black,
  });
  const [splashDone, setSplashDone] = useState(false);
  const { status } = useSession();
  const { colors, sheet } = useTheme();
  // The modal sheets are see-through glass; their screens paint it.
  const { split } = usePanes();
  const sheetOptions = panelOptions(split, {
    presentation: 'modal' as const,
    contentStyle: { backgroundColor: 'transparent' },
  });
  const pushOptions = panelOptions(split, {});

  // Language, clock and theme apply before the first screen draws.
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  useEffect(() => {
    void session.restore();
    void loadPreferences().finally(() => setPreferencesLoaded(true));
  }, []);

  const ready = (fontsLoaded || fontError !== null) && status !== 'loading' && preferencesLoaded;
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
        <PersistQueryClientProvider client={queryClient} persistOptions={offlinePersistOptions}>
          <StatusBar style="auto" />
          {ready ? (
            <Stack
              screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}
              screenLayout={({ route, children }) =>
                PANEL_ROUTES.has(route.name) ? <PanelLayout>{children}</PanelLayout> : children
              }
            >
              <Stack.Protected guard={signedIn}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="place-search" options={sheetOptions} />
                <Stack.Screen name="pick-on-map" options={{ presentation: 'fullScreenModal' }} />
                <Stack.Screen name="data-sources" options={pushOptions} />
                <Stack.Screen name="gallery" options={pushOptions} />
                <Stack.Screen name="checkout" options={sheetOptions} />
                <Stack.Screen name="share" options={sheetOptions} />
                <Stack.Screen name="profile-edit" options={sheetOptions} />
                <Stack.Screen name="places/index" options={pushOptions} />
                <Stack.Screen name="places/edit" options={pushOptions} />
                <Stack.Screen name="places/search" options={sheetOptions} />
                <Stack.Screen name="places/map" options={{ presentation: 'fullScreenModal' }} />
                <Stack.Screen name="history/index" options={pushOptions} />
                <Stack.Screen name="history/[id]" options={pushOptions} />
                <Stack.Screen name="payment-methods" options={pushOptions} />
                <Stack.Screen name="claim/index" options={sheetOptions} />
                <Stack.Screen name="claim/[code]" options={sheetOptions} />
                <Stack.Screen name="active-ticket" options={{ presentation: 'fullScreenModal' }} />
                <Stack.Screen
                  name="sign-in-prompt"
                  options={{
                    presentation: 'formSheet',
                    sheetAllowedDetents: 'fitToContents',
                    sheetGrabberVisible: true,
                    sheetCornerRadius: 32,
                    contentStyle: { backgroundColor: sheet.fill },
                  }}
                />
              </Stack.Protected>
              <Stack.Protected guard={!signedIn}>
                <Stack.Screen name="(auth)" />
              </Stack.Protected>
            </Stack>
          ) : null}
          {!splashDone || !ready ? (
            <AnimatedSplash onDone={finishSplash} onLayout={onSplashLayout} />
          ) : null}
        </PersistQueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

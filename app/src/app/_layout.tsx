import { BagelFatOne_400Regular } from '@expo-google-fonts/bagel-fat-one';
import { Figtree_500Medium, Figtree_700Bold } from '@expo-google-fonts/figtree';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useReducedMotion } from 'react-native-reanimated';

import { StoreProvider } from '@/data/store';
import { useTheme } from '@/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const [loaded, error] = useFonts({ BagelFatOne_400Regular, Figtree_500Medium, Figtree_700Bold });
  const ready = loaded || error !== null;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: theme.panel }}>
      <StoreProvider>
        <StatusBar style={theme.dark ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: theme.panel },
            animation: reduced ? 'fade' : 'default',
          }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="log"
            options={{ presentation: 'fullScreenModal', animation: reduced ? 'fade' : 'slide_from_bottom' }}
          />
          <Stack.Screen
            name="posted/[id]"
            options={{ presentation: 'fullScreenModal', animation: 'fade', gestureEnabled: false }}
          />
          <Stack.Screen
            name="climb/[id]"
            options={{
              presentation: 'formSheet',
              sheetAllowedDetents: [0.65, 0.95], // The taller one leaves room to edit details.
              sheetGrabberVisible: true,
              sheetCornerRadius: 28,
            }}
          />
          <Stack.Screen
            name="recap"
            options={{ presentation: 'fullScreenModal', animation: 'fade' }}
          />
          <Stack.Screen name="gyms/index" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="gyms/[id]" options={{ presentation: 'fullScreenModal' }} />
        </Stack>
      </StoreProvider>
    </GestureHandlerRootView>
  );
}

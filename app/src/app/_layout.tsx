import { BagelFatOne_400Regular } from '@expo-google-fonts/bagel-fat-one';
import { Figtree_500Medium, Figtree_700Bold } from '@expo-google-fonts/figtree';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useReducedMotion } from 'react-native-reanimated';

import { Loading } from '@/components/loading';
import { NotSaved } from '@/components/storage-trouble';
import { StoreProvider, useStore } from '@/data/store';
import { useTheme } from '@/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const theme = useTheme();
  const [loaded, error] = useFonts({ BagelFatOne_400Regular, Figtree_500Medium, Figtree_700Bold });
  const ready = loaded || error !== null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: theme.panel }}>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      {ready && (
        <StoreProvider>
          <Screens />
          <SaveWarning />
        </StoreProvider>
      )}
      {/* Covers the app only until it is ready, so it never adds a wait of its own. */}
      {!ready && <Loading onLayout={() => SplashScreen.hideAsync()} />}
    </GestureHandlerRootView>
  );
}

function SaveWarning() {
  const { saveFailed, retrySave } = useStore();
  return saveFailed && <NotSaved onRetry={retrySave} />;
}

function Screens() {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const { setUp } = useStore();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.panel },
        animation: reduced ? 'fade' : 'default',
      }}
    >
      <Stack.Protected guard={!setUp} redirectTo="(tabs)">
        <Stack.Screen name="welcome" />
      </Stack.Protected>
      <Stack.Protected guard={setUp} redirectTo="welcome">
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
        <Stack.Screen name="climber/[id]" />
        <Stack.Screen name="people" />
      </Stack.Protected>
      <Stack.Screen name="sign-up" options={{ gestureEnabled: false }} />
      <Stack.Screen name="log-in" />
      <Stack.Screen name="forgot-password" />
      <Stack.Screen name="gyms/index" options={{ presentation: 'fullScreenModal' }} />
      <Stack.Screen name="gyms/[id]" options={{ presentation: 'fullScreenModal' }} />
    </Stack>
  );
}

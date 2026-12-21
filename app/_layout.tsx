import { useFonts } from 'expo-font';
import {
  DefaultTheme,
  Stack,
  ThemeProvider,
  router,
  useSegments,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';

import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { ArenaProvider } from '@/contexts/ArenaContext';

export { ErrorBoundary } from 'expo-router';

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  useEffect(() => {
    if (loaded || error) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [loaded, error]);

  useEffect(() => {
    const timer = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => {});
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <AuthProvider>
      <ArenaProvider>
        <ThemeProvider value={DefaultTheme}>
          <StatusBar style="light" />
          <RootLayoutNav />
        </ThemeProvider>
      </ArenaProvider>
    </AuthProvider>
  );
}

function RootLayoutNav() {
  const { user, loading } = useAuth();
  const segments = useSegments();

  useEffect(() => {
    if (loading) return;

    const firstSegment = segments[0];
    const inTabs = firstSegment === '(tabs)';
    const inAuth = firstSegment === 'login' || firstSegment === 'register';

    if (!user && inTabs) {
      router.replace('/login');
    } else if (user && inAuth) {
      router.replace('/(tabs)/map');
    }
  }, [user, loading, segments]);

  return (
    <Stack
      screenOptions={{
        headerTintColor: '#0F172A',
        headerTitleStyle: { fontWeight: '700' },
        headerShadowVisible: false,
      }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="register" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="facility/[id]"
        options={{
          title: 'Detail Fasilitas',
          headerBackTitle: 'Kembali',
        }}
      />
      <Stack.Screen
        name="modal"
        options={{ presentation: 'modal', title: 'Tentang ArenaGo' }}
      />
    </Stack>
  );
}

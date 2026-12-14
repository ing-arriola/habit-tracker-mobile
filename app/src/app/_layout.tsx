import '@/global.css';

import { Fraunces_500Medium_Italic } from '@expo-google-fonts/fraunces/500Medium_Italic';
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold';
import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, type ReactNode } from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from '@/auth/AuthProvider';
import { ServerGate } from '@/components/ServerGate';
import { persister, queryClient } from '@/query/client';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    Fraunces_600SemiBold,
    Fraunces_500Medium_Italic,
  });

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider onReady={() => void SplashScreen.hideAsync()}>
        <AuthProvider>
          <QueryBoundary>
            <Frame>
              <RootNavigator />
            </Frame>
          </QueryBoundary>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function QueryBoundary({ children }: { children: ReactNode }) {
  const { ready, user } = useAuth();
  if (!ready) return null;
  return (
    <PersistQueryClientProvider
      key={user?.id ?? 'signed-out'}
      client={queryClient}
      persistOptions={{ persister, buster: user?.id ?? 'signed-out', maxAge: 1000 * 60 * 60 * 24 * 7 }}>
      {children}
    </PersistQueryClientProvider>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const { colors, scheme } = useTheme();
  const [wide, setWide] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const update = () => setWide(window.innerWidth > 760);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas, alignItems: 'center' }}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <View
        style={{
          flex: 1,
          width: '100%',
          maxWidth: wide ? 440 : undefined,
          backgroundColor: colors.bg,
          ...(wide
            ? {
                marginVertical: 28,
                borderRadius: 28,
                overflow: 'hidden',
                borderWidth: 1,
                borderColor: colors.line,
              }
            : null),
        }}>
        {children}
      </View>
    </View>
  );
}

function RootNavigator() {
  const { user, ready } = useAuth();
  const { colors } = useTheme();
  const navigationTheme = colors.bg === '#10110F' || colors.text === '#F4F2EA' ? DarkTheme : DefaultTheme;
  if (!ready) return null;
  return (
    <NavigationThemeProvider
      value={{
        ...navigationTheme,
        fonts: {
          ...navigationTheme.fonts,
          regular: { ...navigationTheme.fonts.regular, fontFamily: font.regular },
          medium: { ...navigationTheme.fonts.medium, fontFamily: font.medium },
          bold: { ...navigationTheme.fonts.bold, fontFamily: font.bold },
          heavy: { ...navigationTheme.fonts.heavy, fontFamily: font.bold },
        },
        colors: {
          ...navigationTheme.colors,
          background: colors.bg,
          card: colors.bg,
          text: colors.text,
          border: colors.line,
          primary: colors.accent,
        },
      }}>
      <ServerGate>
        <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: colors.bg } }}>
          <Stack.Protected guard={!!user} redirectTo="/sign-in">
            <Stack.Screen name="(app)" />
          </Stack.Protected>
          <Stack.Protected guard={!user} redirectTo="/">
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
        </Stack>
      </ServerGate>
    </NavigationThemeProvider>
  );
}

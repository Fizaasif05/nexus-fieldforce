import { DarkTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AuthProvider, useAuth } from '../src/lib/auth';
import * as SplashScreen from 'expo-splash-screen';
import { tokens } from '@nexus/ui-tokens';

void SplashScreen.preventAutoHideAsync().catch(() => {});

const NexusDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: tokens.colors.primary,
    primaryHover: tokens.colors.primaryHover,
    background: tokens.colors.bg,
    card: tokens.colors.card,
    text: tokens.colors.text,
    border: tokens.colors.border,
    notification: tokens.colors.accent,
  },
};

function RootNavigator() {
  const { status } = useAuth();

  useEffect(() => {
    if (status !== 'loading') {
      void SplashScreen.hideAsync().catch(() => {});
    }
  }, [status]);

  return (
    <ThemeProvider value={NexusDarkTheme}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="login" />
        <Stack.Screen name="(tabs)" />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}

import '@/src/i18n';
import { hydrateLanguage } from '@/src/i18n/language';

import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import 'react-native-reanimated';

import Colors, { type ThemeMode } from '@/constants/Colors';
import { useTheme } from '@/src/store/theme';

// Navigation chrome (headers, back arrows, screen backgrounds) in the picked theme's colors.
const navTheme = (mode: ThemeMode) => {
  const base = mode === 'dark' ? DarkTheme : DefaultTheme;
  const c = Colors[mode];
  return { ...base, colors: { ...base.colors, primary: c.tint, background: c.background, card: c.background, text: c.text, border: c.border } };
};
import migrations from '@/drizzle/migrations';
import { db, ensureWaterSettings, openDb } from '@/src/db/client';
import { markMissed } from '@/src/db/repo/doses';
import { useReminders } from '@/src/notifications/useReminders';
import { useSession } from '@/src/store/session';
import { useSync } from '@/src/sync/sync';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = { anchor: '(tabs)' };

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [open, setOpen] = useState(false);
  const [openError, setOpenError] = useState<Error | null>(null);

  useEffect(() => {
    openDb().then(() => setOpen(true), setOpenError);
  }, []);

  if (openError) return <DbError message={openError.message} />;
  return open ? <Root /> : null;
}

function DbError({ message }: { message: string }) {
  SplashScreen.hideAsync();
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
      <Text>Veritabanı hazırlanamadı: {message}</Text>
    </View>
  );
}

function Root() {
  const { success, error } = useMigrations(db, migrations);
  const [ready, setReady] = useState(false);
  const mode = useTheme((s) => s.mode);
  useReminders(ready, markMissed);
  useSync(ready);
  useEffect(() => {
    if (ready) markMissed();
  }, [ready]);

  useEffect(() => {
    if (!success) return;
    Promise.all([ensureWaterSettings(), useSession.getState().hydrate(), useTheme.getState().hydrate(), hydrateLanguage()])
      .then(() => setReady(true))
      .finally(() => SplashScreen.hideAsync());
  }, [success]);

  if (error) return <DbError message={error.message} />;
  if (!ready) return null;

  return (
    <ThemeProvider value={navTheme(mode)}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </ThemeProvider>
  );
}

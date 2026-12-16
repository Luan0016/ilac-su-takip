import '@/src/i18n';

import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import 'react-native-reanimated';

import Colors from '@/constants/Colors';

// Navigation chrome (headers, back arrows, screen backgrounds) in the app's single dark theme.
const NAV_THEME = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, primary: Colors.dark.tint, background: Colors.dark.background, card: Colors.dark.background, text: Colors.dark.text, border: Colors.dark.border },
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
  useReminders(ready, markMissed);
  useSync(ready);
  useEffect(() => {
    if (ready) markMissed();
  }, [ready]);

  useEffect(() => {
    if (!success) return;
    Promise.all([ensureWaterSettings(), useSession.getState().hydrate()])
      .then(() => setReady(true))
      .finally(() => SplashScreen.hideAsync());
  }, [success]);

  if (error) return <DbError message={error.message} />;
  if (!ready) return null;

  return (
    <ThemeProvider value={NAV_THEME}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </ThemeProvider>
  );
}

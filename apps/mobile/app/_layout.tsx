import '@/src/i18n';

import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import 'react-native-reanimated';

import { useColorScheme } from '@/components/useColorScheme';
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
  const colorScheme = useColorScheme();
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
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </ThemeProvider>
  );
}

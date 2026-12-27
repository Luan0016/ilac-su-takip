import * as Notifications from 'expo-notifications';
import { addDatabaseChangeListener } from 'expo-sqlite';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

import i18n from '@/src/i18n';
import { rescheduleAll } from './reschedule';
import { setupNotifications } from './setup';

// Short, so a medication saved just before closing the app is still scheduled.
const DEBOUNCE_MS = 300;

/** Keeps the scheduled notifications in step with the DB: at start, on return to the app and after data changes. */
export function useReminders(ready: boolean, onForeground?: () => void) {
  useEffect(() => {
    if (!ready || Platform.OS === 'web') return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => void rescheduleAll().catch((e) => console.warn('reschedule failed', e));
    const later = () => {
      clearTimeout(timer);
      timer = setTimeout(refresh, DEBOUNCE_MS);
    };

    // Schedule even if setup failed: reminders must not depend on channel creation.
    void setupNotifications(false)
      .catch((e) => console.warn('notification setup failed', e))
      .finally(refresh);
    const appState = AppState.addEventListener('change', (s) => {
      if (s !== 'active') return;
      onForeground?.();
      refresh();
    });
    const dbChanges = addDatabaseChangeListener(later);
    const taps = Notifications.addNotificationResponseReceivedListener(() => router.navigate('/'));
    // Already scheduled notifications carry their text; re-create them in the new language.
    i18n.on('languageChanged', refresh);
    return () => {
      i18n.off('languageChanged', refresh);
      clearTimeout(timer);
      appState.remove();
      dbChanges.remove();
      taps.remove();
    };
  }, [ready, onForeground]);
}

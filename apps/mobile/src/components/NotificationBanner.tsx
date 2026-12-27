import * as Notifications from 'expo-notifications';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform } from 'react-native';

import { setupNotifications } from '@/src/notifications/setup';
import { Body, Button, Card, useThemeColors } from './ui';

/** Persistent warning while notifications, or exact alarms on Android 14+, are not allowed (never on web, which has no local notifications). */
export function NotificationBanner() {
  const { t } = useTranslation();
  const c = useThemeColors();
  const [granted, setGranted] = useState(true);
  const [exact, setExact] = useState(true);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    void setupNotifications(false).then(setGranted);
    void Notifications.getExactAlarmPermissionsAsync().then((p) => setExact(p.granted));
  }, []);

  if (granted && exact) return null;
  return (
    <Card style={{ borderColor: c.warning }}>
      <Body style={{ color: c.warning, fontWeight: '600' }}>{t(granted ? 'notifications.exactDenied' : 'notifications.denied')}</Body>
      {granted ? (
        // Opens system settings; coming back to the app reschedules everything with exact alarms.
        <Button title={t('notifications.exactAllow')} variant="secondary" onPress={() => void Notifications.requestExactAlarmPermissionsAsync().then((p) => setExact(p.granted))} />
      ) : (
        <Button title={t('notifications.allow')} variant="secondary" onPress={() => void setupNotifications(true).then(setGranted)} />
      )}
    </Card>
  );
}

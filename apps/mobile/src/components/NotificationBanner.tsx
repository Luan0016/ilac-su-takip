import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform } from 'react-native';

import { setupNotifications } from '@/src/notifications/setup';
import { Body, Button, Card, useThemeColors } from './ui';

/** Persistent warning while notifications are not allowed (never on web, which has no local notifications). */
export function NotificationBanner() {
  const { t } = useTranslation();
  const c = useThemeColors();
  const [granted, setGranted] = useState(true);

  useEffect(() => {
    if (Platform.OS !== 'web') void setupNotifications(false).then(setGranted);
  }, []);

  if (granted) return null;
  return (
    <Card style={{ borderColor: c.warning }}>
      <Body style={{ color: c.warning, fontWeight: '600' }}>{t('notifications.denied')}</Body>
      <Button title={t('notifications.allow')} variant="secondary" onPress={() => void setupNotifications(true).then(setGranted)} />
    </Card>
  );
}

import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Platform } from 'react-native';

import { api } from '@/src/api/client';
import { Body, Button, Card, Row, Screen, Title } from '@/src/components/ui';
import { seedDemo } from '@/src/db/seed-demo';
import { useSession } from '@/src/store/session';
import { syncNow, useLastSync } from '@/src/sync/sync';

export default function SettingsScreen() {
  const { t, i18n } = useTranslation();
  const session = useSession((s) => s.session);
  const [demoLoaded, setDemoLoaded] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState(false);
  const lastSync = useLastSync();

  const confirmDelete = () => {
    const remove = () => void api.deleteAccount().catch(() => setSyncError(true));
    // react-native-web has no Alert dialog; the browser's confirm does the same job there.
    if (Platform.OS === 'web') {
      if (window.confirm(t('settings.deleteConfirm'))) remove();
      return;
    }
    Alert.alert(t('settings.deleteAccount'), t('settings.deleteConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('settings.deleteAccount'), style: 'destructive', onPress: remove },
    ]);
  };

  return (
    <Screen>
      <Card>
        <Title>{t('settings.account')}</Title>
        {session ? (
          <>
            <Body>{t('settings.signedInAs', { email: session.user.email })}</Body>
            <Body muted>{lastSync ? t('settings.lastSync', { time: new Date(lastSync).toLocaleString(i18n.language) }) : t('settings.neverSynced')}</Body>
            {syncError && <Body style={{ color: '#C62828' }}>{t('settings.syncFailed')}</Body>}
            <Button
              title={syncing ? t('common.loading') : t('settings.syncNow')}
              variant="secondary"
              disabled={syncing}
              onPress={() => {
                setSyncing(true);
                setSyncError(false);
                syncNow()
                  .catch(() => setSyncError(true))
                  .finally(() => setSyncing(false));
              }}
            />
            <Button title={t('settings.logout')} variant="secondary" onPress={() => void api.logout()} />
            <Button title={t('settings.deleteAccount')} variant="danger" onPress={confirmDelete} />
          </>
        ) : (
          <Row>
            <Button title={t('settings.login')} onPress={() => router.push('/auth/login')} />
            <Button title={t('settings.register')} variant="secondary" onPress={() => router.push('/auth/register')} />
          </Row>
        )}
      </Card>

      <Card>
        <Button title={t('settings.water')} variant="secondary" onPress={() => router.navigate('/water')} />
        <Body>{`${t('settings.language')}: ${t('settings.languageTr')}`}</Body>
      </Card>

      {__DEV__ && (
        <Button
          title={demoLoaded ? t('settings.demoLoaded') : t('settings.loadDemo')}
          variant="secondary"
          disabled={demoLoaded}
          onPress={() => void seedDemo().then(() => setDemoLoaded(true))}
        />
      )}

      <Body muted>{t('settings.disclaimer')}</Body>
      <Body muted>{t('settings.version', { version: Constants.expoConfig?.version ?? '?' })}</Body>
    </Screen>
  );
}

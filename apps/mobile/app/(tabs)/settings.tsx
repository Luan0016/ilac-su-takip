import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Platform, Text, View } from 'react-native';

import { api } from '@/src/api/client';
import { Body, Button, Card, Chip, Divider, Icon, IconTile, ListRow, Screen, useThemeColors } from '@/src/components/ui';
import { LANGUAGES } from '@/src/i18n';
import { setLanguage } from '@/src/i18n/language';
import { seedDemo } from '@/src/db/seed-demo';
import { shareExport } from '@/src/export';
import { useSession } from '@/src/store/session';
import { useTheme } from '@/src/store/theme';
import { syncNow, useLastSync } from '@/src/sync/sync';

export default function SettingsScreen() {
  const { t, i18n } = useTranslation();
  const c = useThemeColors();
  const session = useSession((s) => s.session);
  const [demoLoaded, setDemoLoaded] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(false);
  const lastSync = useLastSync();
  const themeMode = useTheme((s) => s.mode);
  const setThemeMode = useTheme((s) => s.setMode);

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

  const sync = () => {
    setSyncing(true);
    setSyncError(false);
    syncNow()
      .catch(() => setSyncError(true))
      .finally(() => setSyncing(false));
  };

  return (
    <Screen>
      <Card>
        {session ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.tintSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="person" size={28} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.text, fontWeight: '700', fontSize: 16 }}>{session.user.email}</Text>
                <Text style={{ color: c.muted }}>{t('settings.signedIn')}</Text>
              </View>
            </View>
            <Body muted style={{ fontSize: 14 }}>
              {lastSync ? t('settings.lastSync', { time: new Date(lastSync).toLocaleString(i18n.language) }) : t('settings.neverSynced')}
            </Body>
            {syncError && <Body style={{ color: c.danger }}>{t('settings.syncFailed')}</Body>}
            <Button title={syncing ? t('common.loading') : t('settings.syncNow')} icon="sync" disabled={syncing} onPress={sync} />
            <Button
              title={exporting ? t('common.loading') : t('settings.exportData')}
              icon="download"
              variant="secondary"
              disabled={exporting}
              onPress={() => {
                setExporting(true);
                setExportError(false);
                api
                  .exportData()
                  .then(shareExport)
                  .catch(() => setExportError(true))
                  .finally(() => setExporting(false));
              }}
            />
            {exportError && <Body style={{ color: c.danger }}>{t('settings.exportFailed')}</Body>}
            <Button title={t('settings.logout')} icon="logout" variant="secondary" onPress={() => void api.logout()} />
            <Button title={t('settings.deleteAccount')} icon="delete" variant="danger" onPress={confirmDelete} />
          </>
        ) : (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Icon name="account_circle" size={36} />
              <Text style={{ color: c.text, fontWeight: '700', fontSize: 17 }}>{t('settings.account')}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button title={t('settings.login')} icon="login" onPress={() => router.push('/auth/login')} style={{ flex: 1 }} />
              <Button title={t('settings.register')} icon="person_add" variant="secondary" onPress={() => router.push('/auth/register')} style={{ flex: 1 }} />
            </View>
          </>
        )}
      </Card>

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Icon name="palette" size={22} />
          <Text style={{ color: c.text, fontSize: 16, fontWeight: '600' }}>{t('settings.theme')}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {(['dark', 'light'] as const).map((m) => (
            <IconTile
              key={m}
              label={t(`settings.themes.${m}`)}
              icon={m === 'dark' ? 'dark_mode' : 'light_mode'}
              selected={themeMode === m}
              onPress={() => void setThemeMode(m)}
              style={{ flex: 1, width: undefined }}
            />
          ))}
        </View>
      </Card>

      <Card style={{ paddingVertical: 4, gap: 0 }}>
        <ListRow icon="water_drop" label={t('settings.water')} onPress={() => router.push('/water-settings')} />
        <Divider />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
          <Icon name="language" size={22} />
          <Text style={{ flex: 1, color: c.text, fontSize: 16, fontWeight: '500' }}>{t('settings.language')}</Text>
          {LANGUAGES.map((lng) => (
            <Chip key={lng} label={t(lng === 'tr' ? 'settings.languageTr' : 'settings.languageEn')} selected={i18n.language === lng} onPress={() => void setLanguage(lng)} />
          ))}
        </View>
        {__DEV__ && (
          <>
            <Divider />
            <ListRow
              icon="dataset"
              label={demoLoaded ? t('settings.demoLoaded') : t('settings.loadDemo')}
              onPress={demoLoaded ? undefined : () => void seedDemo().then(() => setDemoLoaded(true))}
            />
          </>
        )}
      </Card>

      <Card style={{ flexDirection: 'row', gap: 10 }}>
        <Icon name="info" size={22} color={c.muted} />
        <View style={{ flex: 1, gap: 6 }}>
          <Body muted style={{ fontSize: 14 }}>{t('settings.disclaimer')}</Body>
          <Body muted style={{ fontSize: 13 }}>{t('settings.version', { version: Constants.expoConfig?.version ?? '?' })}</Body>
        </View>
      </Card>
    </Screen>
  );
}

import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, Text, View } from 'react-native';

import { CupButtons } from '@/src/components/CupButtons';
import { Body, Card, Divider, Icon, ListRow, Screen, SectionTitle, useThemeColors } from '@/src/components/ui';
import { WaterRing } from '@/src/components/WaterRing';
import { hhmm } from '@/src/dates';
import { addWater, deleteWater, useWaterToday } from '@/src/db/repo/water';

export default function WaterScreen() {
  const { t } = useTranslation();
  const c = useThemeColors();
  const { totalMl, logs, settings } = useWaterToday();

  const confirmDelete = (id: string, ml: number) =>
    Alert.alert(`${ml} ml`, t('common.delete') + '?', [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: () => void deleteWater(id) },
    ]);

  return (
    <Screen>
      <WaterRing totalMl={totalMl} goalMl={settings.dailyGoalMl} />
      <CupButtons sizes={settings.cupSizesMl} onAdd={addWater} />

      <Card style={{ gap: 4 }}>
        <SectionTitle>{t('water.todayLogs')}</SectionTitle>
        {logs.length === 0 ? <Body muted>{t('water.empty')}</Body> : <Body muted style={{ fontSize: 13 }}>{t('water.deleteHint')}</Body>}
        {logs.map((l, i) => (
          <View key={l.id}>
            {i > 0 && <Divider />}
            <Pressable
              onLongPress={() => confirmDelete(l.id, l.amountMl)}
              accessibilityRole="button"
              accessibilityHint={t('water.deleteHint')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
              <Icon name="water_drop" size={20} color={c.accentBlue} />
              <Text style={{ color: c.text, flex: 1 }}>{hhmm(new Date(l.loggedAt))}</Text>
              <Text style={{ color: c.text, fontWeight: '700' }}>{`${l.amountMl} ml`}</Text>
            </Pressable>
          </View>
        ))}
      </Card>

      <Card style={{ paddingVertical: 2 }}>
        <ListRow icon="tune" label={t('water.settings')} onPress={() => router.push('/water-settings')} />
      </Card>
    </Screen>
  );
}

import { currentStock, daysLeft, parseQuantity, type Schedule } from '@ilac/shared';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, Text, View } from 'react-native';

import { FORM_ICONS } from '@/src/components/MedicationForm';
import { Body, Button, Card, Field, Icon, IconBadge, Screen, useThemeColors } from '@/src/components/ui';
import { logExtraDose, useDoseLogs } from '@/src/db/repo/doses';
import { archiveMedication, restock, useMedications } from '@/src/db/repo/medications';

export default function MedicationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const c = useThemeColors();
  const { meds, schedules } = useMedications();
  const logs = useDoseLogs();
  const [restockValue, setRestockValue] = useState('');
  const med = meds.find((m) => m.id === id);

  if (!med) return <Screen><Body muted>{t('meds.notFound')}</Body></Screen>;

  const medSchedules = schedules.filter((s) => s.medicationId === med.id);
  const stock = currentStock(med, logs);
  const left = daysLeft(med, medSchedules, logs);
  const weekdayNames = t('meds.weekdayShort', { returnObjects: true }) as string[];
  const edit = () => router.push({ pathname: '/medications/edit', params: { id: med.id } });

  const describe = (s: Schedule) => {
    if (s.type === 'daily') return t('meds.planDaily', { times: s.times.join(', ') });
    if (s.type === 'weekdays') return t('meds.planWeekdays', { days: s.weekdays.map((d) => weekdayNames[d - 1]).join(', '), times: s.times.join(', ') });
    return t('meds.planInterval', { hours: s.intervalHours, anchor: s.anchorTime });
  };

  const submitRestock = async () => {
    const quantity = parseQuantity(restockValue);
    if (quantity === null) return;
    await restock(med.id, quantity);
    setRestockValue('');
  };

  const confirmArchive = () =>
    Alert.alert(med.name, t('meds.archive') + '?', [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('meds.archive'), style: 'destructive', onPress: () => void archiveMedication(med.id).then(() => router.back()) },
    ]);

  return (
    <Screen>
      <Stack.Screen options={{ title: t('meds.detail') }} />
      <Card style={{ flexDirection: 'row', alignItems: 'center' }}>
        <IconBadge icon={FORM_ICONS[med.form]} color={med.color} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: c.text, fontSize: 20, fontWeight: '800' }}>{med.name}</Text>
          <Text style={{ color: c.muted }}>{`${t(`meds.forms.${med.form}`)} · ${med.doseAmount} ${med.doseUnit}${med.strength ? ` · ${med.strength}` : ''}`}</Text>
          {med.notes ? <Text style={{ color: c.muted, marginTop: 4 }}>{med.notes}</Text> : null}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.edit')} onPress={edit} hitSlop={10}>
          <Icon name="edit" />
        </Pressable>
      </Card>

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="calendar_month" size={20} />
          <Body style={{ fontWeight: '700' }}>{t('meds.plans')}</Body>
        </View>
        {medSchedules.map((s) => <Body key={s.id} muted>{describe(s)}</Body>)}
      </Card>

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="inventory_2" size={20} />
          <Body style={{ fontWeight: '700', flex: 1 }}>{t('meds.currentStock')}</Body>
          {left !== null && <Text style={{ color: left <= med.refillThresholdDays ? c.warning : c.muted, fontWeight: '600' }}>{t('meds.daysLeft', { count: left })}</Text>}
        </View>
        <Text style={{ color: c.text, fontSize: 22, fontWeight: '800' }}>{`${stock} ${med.doseUnit}`}</Text>
        <Field label={t('meds.restockPrompt')} value={restockValue} onChangeText={setRestockValue} keyboardType="decimal-pad" />
        <Button title={t('meds.restock')} icon="add_box" onPress={submitRestock} />
      </Card>

      <Button title={t('meds.extraDose')} icon="add" variant="secondary" onPress={() => logExtraDose(med.id)} />
      <Button title={t('common.edit')} icon="edit" variant="secondary" onPress={edit} />
      <Button title={t('meds.archive')} icon="archive" variant="danger" onPress={confirmArchive} />
    </Screen>
  );
}

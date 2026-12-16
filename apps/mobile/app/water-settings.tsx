import { waterSettingsSchema } from '@ilac/shared';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { TimeField } from '@/src/components/pickers';
import { Body, Button, Chip, ErrorText, Field, Row, Screen } from '@/src/components/ui';
import { saveWaterSettings, useWaterSettings } from '@/src/db/repo/water';

const WATER_INTERVALS = [30, 60, 90, 120, 180];

/** "Su Ayarları": goal, wake/sleep window, reminder interval and cup sizes. */
export default function WaterSettingsScreen() {
  const { t } = useTranslation();
  const settings = useWaterSettings();
  const toForm = () => ({
    dailyGoalMl: String(settings.dailyGoalMl),
    wakeTime: settings.wakeTime,
    sleepTime: settings.sleepTime,
    intervalMinutes: String(settings.intervalMinutes),
    cupSizesMl: settings.cupSizesMl.join(', '),
  });
  const [form, setForm] = useState(toForm);
  const [error, setError] = useState(false);
  const [saved, setSaved] = useState(false);
  // Re-sync when the stored row loads or changes elsewhere (e.g. onboarding).
  useEffect(() => setForm(toForm()), [settings.dailyGoalMl, settings.wakeTime, settings.sleepTime, settings.intervalMinutes, settings.cupSizesMl.join(',')]);

  const set = (key: keyof typeof form) => (v: string) => (setSaved(false), setForm((f) => ({ ...f, [key]: v })));

  const save = async () => {
    const parsed = waterSettingsSchema.safeParse({
      dailyGoalMl: Number(form.dailyGoalMl),
      wakeTime: form.wakeTime.trim(),
      sleepTime: form.sleepTime.trim(),
      intervalMinutes: Number(form.intervalMinutes),
      cupSizesMl: form.cupSizesMl.split(',').map((s) => Number(s.trim())).filter((n) => n > 0),
      enabled: settings.enabled,
    });
    setError(!parsed.success);
    if (!parsed.success) return;
    await saveWaterSettings(parsed.data);
    setSaved(true);
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: t('water.settings') }} />
      <Field label={t('water.dailyGoal')} value={form.dailyGoalMl} onChangeText={set('dailyGoalMl')} keyboardType="number-pad" icon="flag" />
      <TimeField label={t('water.wakeTime')} value={form.wakeTime} onChange={set('wakeTime')} />
      <TimeField label={t('water.sleepTime')} value={form.sleepTime} onChange={set('sleepTime')} />
      <Body style={{ fontWeight: '600' }}>{t('water.interval')}</Body>
      <Row>
        {WATER_INTERVALS.map((m) => (
          <Chip key={m} label={t('water.everyMinutes', { count: m })} selected={form.intervalMinutes === String(m)} onPress={() => set('intervalMinutes')(String(m))} />
        ))}
      </Row>
      <Field label={t('water.cupSizes')} value={form.cupSizesMl} onChangeText={set('cupSizesMl')} icon="local_drink" />
      {error && <ErrorText>{t('common.invalid')}</ErrorText>}
      <Button title={saved ? t('water.saved') : t('common.save')} icon="check" onPress={save} />
    </Screen>
  );
}

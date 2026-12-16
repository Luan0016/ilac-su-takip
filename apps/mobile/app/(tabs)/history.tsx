import { adherence, waterTotalForDay } from '@ilac/shared';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { Body, Card, Icon, IconBadge, Screen, useThemeColors } from '@/src/components/ui';
import { hhmm, todayIso } from '@/src/dates';
import { useDoseLogs } from '@/src/db/repo/doses';
import { useMedicationNames, useMedications } from '@/src/db/repo/medications';
import { useWaterLogs } from '@/src/db/repo/water';

const DAYS = 14;
const STATUS_ICON = { taken: 'check_circle', skipped: 'cancel', missed: 'cancel', snoozed: 'snooze' } as const;

// shortcut: plain list of the last 14 days; charts come later.
export default function HistoryScreen() {
  const { t, i18n } = useTranslation();
  const c = useThemeColors();
  const logs = useDoseLogs();
  const water = useWaterLogs();
  const names = useMedicationNames();
  const today = new Date();
  const { meds, schedules } = useMedications();
  const weekStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6);
  const week = adherence(meds, schedules, logs, weekStart, today, today);
  const statusColor = { taken: c.tint, skipped: c.danger, missed: c.danger, snoozed: c.warning };

  const days = Array.from({ length: DAYS }, (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - i));
  const sections = days
    .map((day) => {
      const key = todayIso(day);
      const dayLogs = logs
        .filter((l) => todayIso(new Date(l.scheduledAt)) === key)
        .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
      return { day, dayLogs, waterMl: waterTotalForDay(water, day) };
    })
    .filter((s) => s.dayLogs.length > 0 || s.waterMl > 0);

  return (
    <Screen>
      <Card style={{ flexDirection: 'row', alignItems: 'center' }}>
        <IconBadge icon="insights" />
        <Text style={{ color: c.text, fontSize: 17, fontWeight: '700', flex: 1 }}>
          {week.percent === null ? t('history.adherenceNone') : t('history.adherence', { percent: week.percent })}
        </Text>
      </Card>
      {sections.length === 0 && <Body muted>{t('history.empty')}</Body>}
      {sections.map(({ day, dayLogs, waterMl }) => (
        <Card key={day.toISOString()} style={{ gap: 10 }}>
          <Body style={{ fontWeight: '700' }}>{day.toLocaleDateString(i18n.language, { weekday: 'long', day: 'numeric', month: 'long' })}</Body>
          {dayLogs.map((l) => (
            <View key={l.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Icon name={STATUS_ICON[l.status]} size={20} color={statusColor[l.status]} />
              <Text style={{ color: c.text, flex: 1 }}>{`${hhmm(new Date(l.scheduledAt))} · ${names.get(l.medicationId) ?? '?'}`}</Text>
              <Text style={{ color: statusColor[l.status], fontWeight: '600' }}>{t(`history.status.${l.status}`)}</Text>
            </View>
          ))}
          {waterMl > 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Icon name="water_drop" size={20} color={c.accentBlue} />
              <Text style={{ color: c.muted }}>{t('history.water', { total: waterMl })}</Text>
            </View>
          )}
        </Card>
      ))}
    </Screen>
  );
}

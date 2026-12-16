import { DEFAULT_WATER_SETTINGS, upcomingReminders, type Reminder } from '@ilac/shared';
import { and, eq, isNull } from 'drizzle-orm';

import { hhmm } from '@/src/dates';
import { db, WATER_SETTINGS_ID } from '@/src/db/client';
import { doseLogs, medications, schedules, waterLogs, waterSettings } from '@/src/db/schema';
import i18n from '@/src/i18n';
import { Platform } from 'react-native';
import { scheduleReminders } from './schedule';
import { channelsReady } from './setup';

/** Reads the local DB and replaces the scheduled notifications with the next window. */
export async function rescheduleAll(now = new Date()): Promise<number> {
  const meds = db.select().from(medications).where(and(isNull(medications.archivedAt), isNull(medications.deletedAt))).all();
  const settings = db.select().from(waterSettings).where(eq(waterSettings.id, WATER_SETTINGS_ID)).get();
  const reminders = upcomingReminders({
    meds,
    schedules: db.select().from(schedules).where(isNull(schedules.deletedAt)).all(),
    logs: db.select().from(doseLogs).where(isNull(doseLogs.deletedAt)).all(),
    water: settings ?? DEFAULT_WATER_SETTINGS,
    waterLogs: db.select().from(waterLogs).where(isNull(waterLogs.deletedAt)).all(),
    now,
  });
  const byId = new Map(meds.map((m) => [m.id, m]));
  const t = i18n.t.bind(i18n);

  const text = (r: Reminder) => {
    const med = r.medicationId ? byId.get(r.medicationId) : undefined;
    switch (r.kind) {
      case 'med':
        return { title: t('notifications.medTitle', { name: med?.name ?? '' }), body: t('notifications.medBody', { amount: med?.doseAmount, unit: med?.doseUnit, time: hhmm(new Date(r.scheduledAt!)) }) };
      case 'refill':
        return { title: t('notifications.refillTitle', { name: med?.name ?? '' }), body: t('notifications.refillBody') };
      case 'water':
        return { title: t('notifications.waterTitle'), body: t('notifications.waterBody', { goal: (settings ?? DEFAULT_WATER_SETTINGS).dailyGoalMl }) };
      default:
        return { title: t('notifications.keepaliveTitle'), body: t('notifications.keepaliveBody') };
    }
  };
  return scheduleReminders(reminders, text, Platform.OS !== 'android' || channelsReady());
}

import { occurrencesBetween } from './occurrences';
import type { DoseLog, Medication, Schedule, WaterLog, WaterSettings } from './schemas';
import { isLowStock } from './stock';
import { waterTotalForDay } from './today';

export type Reminder = {
  key: string;
  kind: 'med' | 'water' | 'refill' | 'keepalive';
  at: Date;
  medicationId?: string;
  scheduledAt?: string;
};

export type ReminderInput = {
  meds: Medication[];
  schedules: Schedule[];
  logs: DoseLog[];
  water: WaterSettings;
  waterLogs: WaterLog[];
  now: Date;
};

const DAY_MS = 86_400_000;
const pad = (n: number) => String(n).padStart(2, '0');
const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const atTime = (day: Date, hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number) as [number, number];
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m);
};

/**
 * Notifications to schedule now: medication doses and refills first, water after, at most `limit`
 * (iOS allows 64 pending), the last one asking the user to open the app so the window refills.
 */
export function upcomingReminders(input: ReminderInput, opts: { limit?: number; horizonDays?: number } = {}): Reminder[] {
  const { limit = 60, horizonDays = 3 } = opts;
  const { meds, schedules, logs, water, waterLogs, now } = input;
  const end = new Date(now.getTime() + horizonDays * DAY_MS);
  const inWindow = (d: Date) => d.getTime() > now.getTime() && d.getTime() < end.getTime();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const logged = new Set(logs.map((l) => `${l.medicationId}|${l.scheduledAt}`));
  const priority: Reminder[] = [];

  for (const med of meds) {
    if (med.archivedAt) continue;
    const medSchedules = schedules.filter((s) => s.medicationId === med.id);
    for (const s of medSchedules) {
      for (const t of occurrencesBetween(med, s, new Date(now.getTime() + 1), end)) {
        const scheduledAt = t.toISOString();
        if (!logged.has(`${med.id}|${scheduledAt}`)) priority.push({ key: `med:${med.id}:${scheduledAt}`, kind: 'med', at: t, medicationId: med.id, scheduledAt });
      }
    }
    if (isLowStock(med, medSchedules, logs, now)) {
      const ten = atTime(today, '10:00');
      const refillAt = ten.getTime() > now.getTime() ? ten : new Date(ten.getTime() + DAY_MS);
      priority.push({ key: `refill:${med.id}:${isoDay(refillAt)}`, kind: 'refill', at: refillAt, medicationId: med.id });
    }
  }

  const activeMedIds = new Set(meds.filter((m) => !m.archivedAt).map((m) => m.id));
  for (const l of logs) {
    if (l.status !== 'snoozed' || !l.snoozedUntil || !activeMedIds.has(l.medicationId)) continue;
    const t = new Date(l.snoozedUntil);
    if (inWindow(t)) priority.push({ key: `med:${l.medicationId}:${l.scheduledAt}`, kind: 'med', at: t, medicationId: l.medicationId, scheduledAt: l.scheduledAt });
  }

  const waterReminders: Reminder[] = [];
  if (water.enabled) {
    const goalReachedToday = waterTotalForDay(waterLogs, now) >= water.dailyGoalMl;
    // Start one day back: yesterday's window may run past midnight.
    for (let offset = -1; offset <= horizonDays; offset++) {
      const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
      if (offset === 0 && goalReachedToday) continue;
      const start = atTime(day, water.wakeTime);
      let stop = atTime(day, water.sleepTime);
      if (stop.getTime() <= start.getTime()) stop = new Date(stop.getTime() + DAY_MS);
      for (let t = start.getTime(); t < stop.getTime(); t += water.intervalMinutes * 60_000) {
        const at = new Date(t);
        if (inWindow(at)) waterReminders.push({ key: `water:${at.toISOString()}`, kind: 'water', at });
      }
    }
  }

  const byTime = (a: Reminder, b: Reminder) => a.at.getTime() - b.at.getTime();
  const picked = priority.sort(byTime).slice(0, limit - 1);
  picked.push(...waterReminders.sort(byTime).slice(0, limit - 1 - picked.length));
  picked.sort(byTime);
  const last = picked[picked.length - 1];
  if (last) picked.push({ key: 'keepalive', kind: 'keepalive', at: new Date(last.at.getTime() + 60_000) });
  return picked;
}

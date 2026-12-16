import { occurrencesBetween } from './occurrences';
import type { DoseLog, Medication, Schedule } from './schemas';

/**
 * Planned doses with no decision `graceMinutes` after their time (or after an expired snooze),
 * looking back `lookbackDays` calendar days. These get status 'missed'.
 */
export function missedDoses(
  meds: Medication[],
  schedules: Schedule[],
  logs: DoseLog[],
  now: Date,
  graceMinutes = 60,
  lookbackDays = 2,
): { medicationId: string; scheduledAt: string }[] {
  const cutoff = now.getTime() - graceMinutes * 60_000;
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - lookbackDays);
  const logByKey = new Map(logs.map((l) => [`${l.medicationId}|${l.scheduledAt}`, l]));
  const out: { medicationId: string; scheduledAt: string }[] = [];

  for (const med of meds) {
    for (const s of schedules) {
      if (s.medicationId !== med.id) continue;
      for (const t of occurrencesBetween(med, s, from, new Date(cutoff + 1))) {
        const scheduledAt = t.toISOString();
        const l = logByKey.get(`${med.id}|${scheduledAt}`);
        const expiredSnooze = l?.status === 'snoozed' && l.snoozedUntil !== null && Date.parse(l.snoozedUntil) <= cutoff;
        if (!l || expiredSnooze) out.push({ medicationId: med.id, scheduledAt });
      }
    }
  }
  return out.sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
}

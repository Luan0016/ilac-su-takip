import { occurrencesBetween } from './occurrences';
import type { DoseLog, Medication, Schedule } from './schemas';

export type Adherence = { planned: number; taken: number; percent: number | null };

/** Share of planned doses in [from, min(to, now)) that were taken (late counts). Extra doses outside the plan are not counted. */
export function adherence(meds: Medication[], schedules: Schedule[], logs: DoseLog[], from: Date, to: Date, now = new Date()): Adherence {
  const end = new Date(Math.min(to.getTime(), now.getTime()));
  const takenKeys = new Set(logs.filter((l) => l.status === 'taken').map((l) => `${l.medicationId}|${l.scheduledAt}`));
  let planned = 0;
  let taken = 0;
  for (const med of meds) {
    for (const s of schedules) {
      if (s.medicationId !== med.id) continue;
      for (const t of occurrencesBetween(med, s, from, end)) {
        planned++;
        if (takenKeys.has(`${med.id}|${t.toISOString()}`)) taken++;
      }
    }
  }
  return { planned, taken, percent: planned === 0 ? null : Math.round((taken / planned) * 100) };
}

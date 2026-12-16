import { doseLogId, missedDoses, type DoseLog } from '@ilac/shared';
import { and, eq, isNull, sql } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';

import { db, touched } from '../client';
import { doseLogs, medications, schedules } from '../schema';

export function useDoseLogs(): DoseLog[] {
  const { data } = useLiveQuery(db.select().from(doseLogs).where(isNull(doseLogs.deletedAt)));
  return data ?? [];
}

/** One row per (medication, planned time), with the same id on every device. A decision also revives an undone dose. */
export async function setDoseStatus(medicationId: string, scheduledAt: Date, status: 'taken' | 'skipped'): Promise<void> {
  const iso = scheduledAt.toISOString();
  const takenAt = status === 'taken' ? new Date().toISOString() : null;
  const change = { status, takenAt, snoozedUntil: null, deletedAt: null, ...touched() };
  db.insert(doseLogs)
    .values({ id: doseLogId(medicationId, iso), medicationId, scheduledAt: iso, ...change })
    .onConflictDoUpdate({ target: [doseLogs.medicationId, doseLogs.scheduledAt], set: change })
    .run();
}

/** "Geri al": the dose is pending again and, if it was taken, the stock comes back. Kept as a tombstone for sync. */
export async function clearDoseStatus(medicationId: string, scheduledAt: Date): Promise<void> {
  db.update(doseLogs)
    .set({ deletedAt: new Date().toISOString(), ...touched() })
    .where(and(eq(doseLogs.medicationId, medicationId), eq(doseLogs.scheduledAt, scheduledAt.toISOString())))
    .run();
}

/** A dose outside the plan, taken now. */
export async function logExtraDose(medicationId: string): Promise<void> {
  const now = new Date().toISOString();
  db.insert(doseLogs)
    .values({ id: doseLogId(medicationId, now), medicationId, scheduledAt: now, status: 'taken', takenAt: now, snoozedUntil: null, ...touched() })
    .onConflictDoNothing()
    .run();
}

/** Writes 'missed' for planned doses with no decision an hour after their time. Never overwrites a live decision. */
export function markMissed(now = new Date()): number {
  const meds = db.select().from(medications).where(and(isNull(medications.archivedAt), isNull(medications.deletedAt))).all();
  const scheds = db.select().from(schedules).where(isNull(schedules.deletedAt)).all();
  const logs = db.select().from(doseLogs).where(isNull(doseLogs.deletedAt)).all();
  const missed = missedDoses(meds, scheds, logs, now);
  for (const m of missed) {
    const change = { status: 'missed' as const, takenAt: null, snoozedUntil: null, deletedAt: null, ...touched() };
    db.insert(doseLogs)
      .values({ id: doseLogId(m.medicationId, m.scheduledAt), ...m, ...change })
      // Only an undone (tombstoned) dose or an expired snooze may turn into 'missed'.
      .onConflictDoUpdate({
        target: [doseLogs.medicationId, doseLogs.scheduledAt],
        set: change,
        setWhere: sql`${doseLogs.deletedAt} is not null or ${doseLogs.status} = 'snoozed'`,
      })
      .run();
  }
  return missed.length;
}

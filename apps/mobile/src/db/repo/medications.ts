import { stockAfterEdit, type Medication, type MedicationInput, type Schedule, type ScheduleInput } from '@ilac/shared';
import { and, eq, isNull } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';

import { newId } from '@/src/id';
import { db, touched } from '../client';
import { doseLogs, medications, schedules } from '../schema';

export function useMedications(): { meds: Medication[]; schedules: Schedule[] } {
  const { data: meds } = useLiveQuery(
    db.select().from(medications).where(and(isNull(medications.archivedAt), isNull(medications.deletedAt))).orderBy(medications.name),
  );
  const { data: scheds } = useLiveQuery(db.select().from(schedules).where(isNull(schedules.deletedAt)));
  return { meds: meds ?? [], schedules: scheds ?? [] };
}

/** Creates or updates a medication and replaces its schedules in one transaction; returns its id. */
export async function saveMedication(input: MedicationInput, scheduleInputs: ScheduleInput[], id?: string): Promise<string> {
  const now = new Date().toISOString();
  const medId = id ?? newId();
  db.transaction((tx) => {
    const existing = id ? tx.select().from(medications).where(eq(medications.id, id)).get() : undefined;
    if (existing) {
      const logs = tx.select().from(doseLogs).where(and(eq(doseLogs.medicationId, medId), isNull(doseLogs.deletedAt))).all();
      tx.update(medications)
        .set({ ...input, ...stockAfterEdit(existing, logs, input.stockQuantity, now), ...touched() })
        .where(eq(medications.id, medId))
        .run();
      // Old schedules become tombstones so other devices drop them too.
      tx.update(schedules)
        .set({ deletedAt: now, ...touched() })
        .where(and(eq(schedules.medicationId, medId), isNull(schedules.deletedAt)))
        .run();
    } else {
      tx.insert(medications).values({ ...input, id: medId, stockSetAt: now, archivedAt: null, ...touched() }).run();
    }
    for (const s of scheduleInputs) tx.insert(schedules).values({ ...s, id: newId(), medicationId: medId, ...touched() }).run();
  });
  return medId;
}

/** "Kutu aldım": new stock counted from now on. */
export async function restock(id: string, quantity: number): Promise<void> {
  db.update(medications).set({ stockQuantity: quantity, stockSetAt: new Date().toISOString(), ...touched() }).where(eq(medications.id, id)).run();
}

export async function archiveMedication(id: string): Promise<void> {
  db.update(medications).set({ archivedAt: new Date().toISOString(), ...touched() }).where(eq(medications.id, id)).run();
}

/** id → name for every medication, archived ones included (history needs them). */
export function useMedicationNames(): Map<string, string> {
  const { data } = useLiveQuery(db.select({ id: medications.id, name: medications.name }).from(medications));
  return new Map((data ?? []).map((m) => [m.id, m.name]));
}

import type { PullResult, SyncChanges } from '@ilac/shared';
import { and, eq } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { addDatabaseChangeListener } from 'expo-sqlite';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

import { api } from '@/src/api/client';
import { db, WATER_SETTINGS_ID } from '@/src/db/client';
import { doseLogs, medications, schedules, syncState, waterLogs, waterSettings } from '@/src/db/schema';
import { rescheduleAll } from '@/src/notifications/reschedule';
import { useSession } from '@/src/store/session';
import { skipDirty, toWire, waterSettingsToWire } from './wire';

const BATCH = 200; // rows per push request, keeps bodies under the API's 100 kB JSON limit
const DEBOUNCE_MS = 5000;
const TABLES = { medications, schedules, doseLogs, waterLogs } as const;
type Table = keyof typeof TABLES;

const emptyChanges = (): SyncChanges => ({ medications: [], schedules: [], doseLogs: [], waterLogs: [], waterSettings: null });
const readState = (key: string) => db.select().from(syncState).where(eq(syncState.key, key)).get()?.value ?? null;
const writeState = (key: string, value: string) =>
  db.insert(syncState).values({ key, value }).onConflictDoUpdate({ target: syncState.key, set: { value } }).run();

let running: Promise<{ pushed: number; pulled: number }> | null = null;

/** Pushes local changes, pulls the server's, then refreshes reminders. One run at a time; no-op when signed out. */
export function syncNow(): Promise<{ pushed: number; pulled: number }> {
  running ??= doSync().finally(() => {
    running = null;
  });
  return running;
}

async function doSync() {
  if (!useSession.getState().session) return { pushed: 0, pulled: 0 };
  const pushed = await push();
  const res = await api.syncPull(readState('cursor'));
  const pulled = apply(res);
  writeState('cursor', res.cursor);
  writeState('lastSyncAt', new Date().toISOString());
  await rescheduleAll();
  return { pushed, pulled };
}

async function push(): Promise<number> {
  const settings = db.select().from(waterSettings).where(and(eq(waterSettings.id, WATER_SETTINGS_ID), eq(waterSettings.dirty, true))).get();
  let pending = settings ? waterSettingsToWire(settings) : null;
  let pushed = 0;

  // Medications go first so the server already owns them when their schedules and doses arrive.
  for (const name of Object.keys(TABLES) as Table[]) {
    const table = TABLES[name];
    const rows = db.select().from(table).where(eq(table.dirty, true)).all();
    for (let i = 0; i < rows.length; i += BATCH) {
      const chunk = rows.slice(i, i + BATCH);
      await api.syncPush({ ...emptyChanges(), [name]: chunk.map(toWire), waterSettings: pending });
      pending = null;
      // Clean only rows not edited again while the request was in flight.
      for (const r of chunk) db.update(table).set({ dirty: false }).where(and(eq(table.id, r.id), eq(table.updatedAt, r.updatedAt))).run();
      pushed += chunk.length;
    }
  }
  if (pending && settings) {
    await api.syncPush({ ...emptyChanges(), waterSettings: pending });
    db.update(waterSettings).set({ dirty: false }).where(and(eq(waterSettings.id, WATER_SETTINGS_ID), eq(waterSettings.updatedAt, settings.updatedAt))).run();
    pushed++;
  }
  return pushed;
}

function apply(res: PullResult): number {
  let count = 0;
  db.transaction((tx) => {
    const dirtyIds = (table: (typeof TABLES)[Table]) => new Set(tx.select({ id: table.id }).from(table).where(eq(table.dirty, true)).all().map((r) => r.id));

    for (const r of skipDirty(res.medications, dirtyIds(medications))) {
      tx.insert(medications).values({ ...r, dirty: false }).onConflictDoUpdate({ target: medications.id, set: { ...r, dirty: false } }).run();
      count++;
    }
    for (const r of skipDirty(res.schedules, dirtyIds(schedules))) {
      tx.insert(schedules).values({ ...r, dirty: false }).onConflictDoUpdate({ target: schedules.id, set: { ...r, dirty: false } }).run();
      count++;
    }
    for (const r of skipDirty(res.doseLogs, dirtyIds(doseLogs))) {
      // Keyed by (medication, time): an older local row with another id is merged into the server's.
      tx.insert(doseLogs).values({ ...r, dirty: false }).onConflictDoUpdate({ target: [doseLogs.medicationId, doseLogs.scheduledAt], set: { ...r, dirty: false } }).run();
      count++;
    }
    for (const r of skipDirty(res.waterLogs, dirtyIds(waterLogs))) {
      tx.insert(waterLogs).values({ ...r, dirty: false }).onConflictDoUpdate({ target: waterLogs.id, set: { ...r, dirty: false } }).run();
      count++;
    }
    const localSettings = tx.select().from(waterSettings).where(eq(waterSettings.id, WATER_SETTINGS_ID)).get();
    if (res.waterSettings && !localSettings?.dirty) {
      tx.update(waterSettings).set({ ...res.waterSettings, dirty: false }).where(eq(waterSettings.id, WATER_SETTINGS_ID)).run();
      count++;
    }
  });
  return count;
}

/** Syncs after sign-in, on return to the app and a few seconds after local changes (native). */
export function useSync(ready: boolean) {
  useEffect(() => {
    if (!ready) return;
    const run = () => void syncNow().catch((e) => console.warn('sync failed', e));
    let signedIn = !!useSession.getState().session;
    const unsubscribe = useSession.subscribe((s) => {
      if (s.session && !signedIn) run();
      signedIn = !!s.session;
    });
    run();
    const appState = AppState.addEventListener('change', (s) => s === 'active' && run());
    let timer: ReturnType<typeof setTimeout> | undefined;
    const dbChanges =
      Platform.OS === 'web'
        ? null
        : addDatabaseChangeListener((e) => {
            if (running || e.tableName === 'sync_state') return; // ignore the sync's own writes
            clearTimeout(timer);
            timer = setTimeout(run, DEBOUNCE_MS);
          });
    return () => {
      unsubscribe();
      appState.remove();
      dbChanges?.remove();
      clearTimeout(timer);
    };
  }, [ready]);
}

export function useLastSync(): string | null {
  const { data } = useLiveQuery(db.select().from(syncState).where(eq(syncState.key, 'lastSyncAt')));
  return data?.[0]?.value ?? null;
}

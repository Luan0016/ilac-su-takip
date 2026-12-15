import { DEFAULT_WATER_SETTINGS } from '@ilac/shared';
import { drizzle, type ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { openDatabaseAsync, openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';
import * as schema from './schema';

const NAME = 'ilac.db';

// Assigned once by openDb() before any screen renders (RootLayout waits for it).
export let sqlite: SQLiteDatabase;
export let db: ExpoSQLiteDatabase<typeof schema>;

/** Opens the database once. On web the SQLite worker must finish loading before sync calls work. */
export async function openDb(): Promise<void> {
  if (db) return;
  if (Platform.OS === 'web') await openDatabaseAsync(NAME);
  // enableChangeListener lets useLiveQuery re-render screens when rows change.
  sqlite = openDatabaseSync(NAME, { enableChangeListener: true });
  sqlite.execSync('PRAGMA foreign_keys = ON;');
  db = drizzle(sqlite, { schema });
}

export const WATER_SETTINGS_ID = 'default';

/** Columns every local write sets, so sync knows the row changed. */
export const touched = () => ({ updatedAt: new Date().toISOString(), dirty: true });

/** Creates the single water settings row on first launch. */
export async function ensureWaterSettings(): Promise<void> {
  await db
    .insert(schema.waterSettings)
    .values({ id: WATER_SETTINGS_ID, ...DEFAULT_WATER_SETTINGS, onboarded: false })
    .onConflictDoNothing();
}

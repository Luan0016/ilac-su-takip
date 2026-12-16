/** Local row → wire row: `dirty` is local bookkeeping only. */
export function toWire<T extends { dirty: boolean }>({ dirty: _, ...row }: T): Omit<T, 'dirty'> {
  return row;
}

/** The single settings row is keyed by user on the server, and onboarding is a per-device flag. */
export function waterSettingsToWire<T extends { id: string; onboarded: boolean; deletedAt: string | null; dirty: boolean }>(row: T) {
  const { id: _, onboarded: __, deletedAt: ___, dirty: ____, ...wire } = row;
  return wire;
}

/** Pulled rows that would overwrite a local change not pushed yet are skipped; that change goes up next push. */
export function skipDirty<T extends { id: string }>(rows: T[], dirtyIds: Set<string>): T[] {
  return rows.filter((r) => !dirtyIds.has(r.id));
}

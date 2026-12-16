import { v5 } from 'uuid';

// Fixed namespace for dose log ids; changing it would split every existing dose into a new row.
const DOSE_LOG_NAMESPACE = '3f6c1e2a-8d4b-4c7e-9a1f-5b2d7e8c9a01';

/** Same medication + planned time → same id on every device, so sync merges instead of duplicating. */
export function doseLogId(medicationId: string, scheduledAtIso: string): string {
  return v5(`${medicationId}|${scheduledAtIso}`, DOSE_LOG_NAMESPACE);
}

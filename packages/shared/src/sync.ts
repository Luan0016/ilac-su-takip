import { z } from 'zod';
import { DOSE_STATUSES, MEDICATION_FORMS, waterSettingsSchema } from './schemas';

// Wire format for POST /sync/push and GET /sync/pull. Validated at the API boundary.
const id = z.uuid();
const instant = z.iso.datetime();
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const tracked = { updatedAt: instant, deletedAt: instant.nullable() };

export const medicationRowSchema = z.object({
  id,
  name: z.string().trim().min(1).max(100),
  form: z.enum(MEDICATION_FORMS),
  doseAmount: z.number().positive(),
  doseUnit: z.string().trim().min(1).max(20),
  strength: z.string().max(50).nullable(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  notes: z.string().max(500).nullable(),
  startDate: day,
  endDate: day.nullable(),
  stockQuantity: z.number().min(0),
  stockSetAt: instant,
  refillThresholdDays: z.number().int().min(0).max(90),
  archivedAt: instant.nullable(),
  ...tracked,
});

export const scheduleRowSchema = z.object({
  id,
  medicationId: id,
  type: z.enum(['daily', 'weekdays', 'interval']),
  times: z.array(hhmm).max(24),
  weekdays: z.array(z.number().int().min(1).max(7)).max(7),
  intervalHours: z.number().int().min(1).max(24).nullable(),
  anchorTime: hhmm.nullable(),
  ...tracked,
});

export const doseLogRowSchema = z.object({
  id,
  medicationId: id,
  scheduledAt: instant,
  status: z.enum(DOSE_STATUSES),
  takenAt: instant.nullable(),
  snoozedUntil: instant.nullable(),
  ...tracked,
});

export const waterLogRowSchema = z.object({ id, amountMl: z.number().int().min(1).max(5000), loggedAt: instant, ...tracked });

export const waterSettingsRowSchema = waterSettingsSchema.extend({ updatedAt: instant });

const MAX_ROWS = 2000;

export const syncChangesSchema = z.object({
  medications: z.array(medicationRowSchema).max(MAX_ROWS).default([]),
  schedules: z.array(scheduleRowSchema).max(MAX_ROWS).default([]),
  doseLogs: z.array(doseLogRowSchema).max(MAX_ROWS).default([]),
  waterLogs: z.array(waterLogRowSchema).max(MAX_ROWS).default([]),
  waterSettings: waterSettingsRowSchema.nullable().default(null),
});

export type SyncChanges = z.infer<typeof syncChangesSchema>;
export type PushResult = { accepted: number; rejected: string[] };
export type PullResult = SyncChanges & { cursor: string };

import { describe, expect, it } from 'vitest';
import { doseLogId } from './ids';
import { missedDoses } from './missed';
import { log, med, sched } from './test-utils';

const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m);
const s8 = [sched({ times: ['08:00'] })];
const m16 = () => med({ startDate: '2026-12-16' }); // only today's dose is in range

describe('doseLogId', () => {
  it('doseLogId_is_stable_and_differs_by_time', () => {
    const a = doseLogId('m1', at(16, 8).toISOString());
    expect(a).toBe(doseLogId('m1', at(16, 8).toISOString()));
    expect(a).not.toBe(doseLogId('m1', at(16, 20).toISOString()));
    expect(a).not.toBe(doseLogId('m2', at(16, 8).toISOString()));
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});

describe('missedDoses', () => {
  it('marks_dose_older_than_60_min_without_log', () => {
    expect(missedDoses([m16()], s8, [], at(16, 9, 1))).toEqual([{ medicationId: 'm1', scheduledAt: at(16, 8).toISOString() }]);
    expect(missedDoses([m16()], s8, [], at(16, 8, 59))).toEqual([]);
  });

  it('ignores_logged_doses_and_active_snoozes', () => {
    const taken = log({ scheduledAt: at(16, 8).toISOString() });
    expect(missedDoses([m16()], s8, [taken], at(16, 12))).toEqual([]);
    const snoozed = log({ scheduledAt: at(16, 8).toISOString(), status: 'snoozed', takenAt: null, snoozedUntil: at(16, 12, 30).toISOString() });
    expect(missedDoses([m16()], s8, [snoozed], at(16, 12))).toEqual([]);
  });

  it('snooze_expired_over_60_min_ago_becomes_missed', () => {
    const snoozed = log({ scheduledAt: at(16, 8).toISOString(), status: 'snoozed', takenAt: null, snoozedUntil: at(16, 8, 10).toISOString() });
    expect(missedDoses([m16()], s8, [snoozed], at(16, 12))).toEqual([{ medicationId: 'm1', scheduledAt: at(16, 8).toISOString() }]);
  });

  it('looks_back_only_two_days', () => {
    const r = missedDoses([med()], s8, [], at(16, 12));
    expect(r.map((x) => new Date(x.scheduledAt).getDate())).toEqual([14, 15, 16]);
  });

  it('ignores_archived_and_not_started', () => {
    expect(missedDoses([med({ archivedAt: at(1, 0).toISOString() })], s8, [], at(16, 12))).toEqual([]);
    expect(missedDoses([med({ startDate: '2026-12-17' })], s8, [], at(16, 12))).toEqual([]);
  });
});

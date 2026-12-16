import { describe, expect, it } from 'vitest';
import { upcomingReminders, type Reminder } from './reminders';
import { DEFAULT_WATER_SETTINGS, type WaterSettings } from './schemas';
import { log, med, sched } from './test-utils';

const NOW = new Date(2026, 11, 16, 7, 30); // 16 Ara 07:30 yerel
const noWater: WaterSettings = { ...DEFAULT_WATER_SETTINGS, enabled: false };
const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m);
const hhmm = (r: Reminder) => `${r.at.getDate()} ${String(r.at.getHours()).padStart(2, '0')}:${String(r.at.getMinutes()).padStart(2, '0')}`;
const base = { meds: [med()], schedules: [sched({ times: ['08:00', '20:00'] })], logs: [], water: noWater, waterLogs: [], now: NOW };

describe('upcomingReminders', () => {
  it('med_daily_next_three_days', () => {
    const r = upcomingReminders(base).filter((x) => x.kind === 'med');
    expect(r.map(hhmm)).toEqual(['16 08:00', '16 20:00', '17 08:00', '17 20:00', '18 08:00', '18 20:00']);
    expect(r[0]).toMatchObject({ key: `med:m1:${at(16, 8).toISOString()}`, medicationId: 'm1', scheduledAt: at(16, 8).toISOString() });
  });

  it('skips_doses_already_logged', () => {
    const logs = [log({ scheduledAt: at(16, 8).toISOString(), takenAt: at(16, 7, 20).toISOString() })];
    expect(upcomingReminders({ ...base, logs }).filter((x) => x.kind === 'med').map(hhmm)[0]).toBe('16 20:00');
  });

  it('snoozed_dose_uses_snoozedUntil', () => {
    const now = at(16, 8, 5);
    const logs = [log({ scheduledAt: at(16, 8).toISOString(), status: 'snoozed', takenAt: null, snoozedUntil: at(16, 8, 15).toISOString() })];
    const r = upcomingReminders({ ...base, logs, now }).filter((x) => x.kind === 'med');
    expect(r[0]).toMatchObject({ key: `med:m1:${at(16, 8).toISOString()}`, scheduledAt: at(16, 8).toISOString() });
    expect(hhmm(r[0]!)).toBe('16 08:15');
  });

  it('med_interval_after_midnight', () => {
    const r = upcomingReminders({ ...base, meds: [med({ startDate: '2026-12-16' })], schedules: [sched({ type: 'interval', times: [], intervalHours: 8, anchorTime: '08:00' })] });
    expect(r.filter((x) => x.kind === 'med').map(hhmm).slice(0, 4)).toEqual(['16 08:00', '16 16:00', '17 00:00', '17 08:00']);
  });

  it('water_respects_sleep_window', () => {
    const water = { ...DEFAULT_WATER_SETTINGS, wakeTime: '08:00', sleepTime: '23:00', intervalMinutes: 90 };
    const r = upcomingReminders({ ...base, meds: [], schedules: [], water }).filter((x) => x.kind === 'water');
    expect(r.length).toBeGreaterThan(0);
    for (const x of r) {
      const minutes = x.at.getHours() * 60 + x.at.getMinutes();
      expect(minutes).toBeGreaterThanOrEqual(8 * 60);
      expect(minutes).toBeLessThan(23 * 60);
    }
    expect(r.map(hhmm).slice(0, 2)).toEqual(['16 08:00', '16 09:30']);
  });

  it('water_window_past_midnight', () => {
    const water = { ...DEFAULT_WATER_SETTINGS, wakeTime: '10:00', sleepTime: '02:00', intervalMinutes: 120 };
    const r = upcomingReminders({ ...base, meds: [], schedules: [], water, now: at(16, 23, 30) }).filter((x) => x.kind === 'water');
    expect(r.map(hhmm).slice(0, 2)).toEqual(['17 00:00', '17 10:00']);
  });

  it('water_stops_when_goal_reached_today', () => {
    const water = { ...DEFAULT_WATER_SETTINGS, dailyGoalMl: 2000 };
    const waterLogs = [{ id: 'w', amountMl: 2000, loggedAt: at(16, 7).toISOString() }];
    const r = upcomingReminders({ ...base, meds: [], schedules: [], water, waterLogs }).filter((x) => x.kind === 'water');
    expect(r.some((x) => x.at.getDate() === 16)).toBe(false);
    expect(r.some((x) => x.at.getDate() === 17)).toBe(true);
  });

  it('refill_once_at_next_10', () => {
    const low = med({ stockQuantity: 4, refillThresholdDays: 7 });
    const r = upcomingReminders({ ...base, meds: [low] }).filter((x) => x.kind === 'refill');
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ key: 'refill:m1:2026-12-16', medicationId: 'm1' });
    expect(hhmm(r[0]!)).toBe('16 10:00');
    const afterTen = upcomingReminders({ ...base, meds: [low], now: at(16, 11) }).filter((x) => x.kind === 'refill');
    expect(hhmm(afterTen[0]!)).toBe('17 10:00');
  });

  it('limit_60_keeps_meds_first_and_ends_with_keepalive', () => {
    const meds = ['a', 'b', 'c', 'd'].map((id) => med({ id, stockQuantity: 1000 })); // no refill reminders
    const schedules = meds.map((m) => sched({ id: `s-${m.id}`, medicationId: m.id, times: ['08:00', '12:00', '16:00', '20:00'] }));
    const water = { ...DEFAULT_WATER_SETTINGS, intervalMinutes: 30 };
    const r = upcomingReminders({ ...base, meds, schedules, water });
    expect(r).toHaveLength(60);
    expect(r.filter((x) => x.kind === 'med')).toHaveLength(48);
    expect(r.filter((x) => x.kind === 'water')).toHaveLength(11);
    const last = r[r.length - 1]!;
    expect(last.kind).toBe('keepalive');
    expect(last.at.getTime()).toBeGreaterThan(r[r.length - 2]!.at.getTime());
  });

  it('nothing_before_now_and_sorted', () => {
    const r = upcomingReminders({ ...base, water: DEFAULT_WATER_SETTINGS, now: at(16, 12) });
    expect(r.every((x) => x.at.getTime() > at(16, 12).getTime())).toBe(true);
    expect(r.map((x) => x.at.getTime())).toEqual([...r.map((x) => x.at.getTime())].sort((a, b) => a - b));
  });

  it('archived_medication_and_disabled_water_give_nothing', () => {
    expect(upcomingReminders({ ...base, meds: [med({ archivedAt: at(1, 0).toISOString() })] })).toEqual([]);
  });
});

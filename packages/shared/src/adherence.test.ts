import { describe, expect, it } from 'vitest';
import { adherence } from './adherence';
import { log, med, sched } from './test-utils';

const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m);
const m = med({ startDate: '2026-12-14' });
const s = [sched({ times: ['08:00', '20:00'] })];
const taken = (d: number, h: number) => log({ scheduledAt: at(d, h).toISOString(), takenAt: at(d, h, 30).toISOString() });

describe('adherence', () => {
  it('counts_only_past_doses', () => {
    // 14–16 Ara, now 16 Ara 12:00 → planned: 14×2, 15×2, 16 08:00 = 5
    const r = adherence([m], s, [taken(14, 8), taken(14, 20), taken(15, 8)], at(14, 0), at(17, 0), at(16, 12));
    expect(r).toEqual({ planned: 5, taken: 3, percent: 60 });
  });

  it('null_when_nothing_planned', () => {
    expect(adherence([m], [], [], at(14, 0), at(17, 0), at(16, 12))).toEqual({ planned: 0, taken: 0, percent: null });
  });

  it('taken_late_counts_and_skipped_or_missed_do_not', () => {
    const logs = [
      log({ scheduledAt: at(14, 8).toISOString(), takenAt: at(14, 13).toISOString() }),
      log({ scheduledAt: at(14, 20).toISOString(), status: 'skipped', takenAt: null }),
      log({ scheduledAt: at(15, 8).toISOString(), status: 'missed', takenAt: null }),
    ];
    expect(adherence([m], s, logs, at(14, 0), at(15, 12), at(16, 12))).toEqual({ planned: 3, taken: 1, percent: 33 });
  });

  it('extra_doses_outside_the_plan_are_not_counted', () => {
    const extra = log({ scheduledAt: at(14, 15).toISOString(), takenAt: at(14, 15).toISOString() });
    expect(adherence([m], s, [extra], at(14, 0), at(15, 0), at(16, 12))).toEqual({ planned: 2, taken: 0, percent: 0 });
  });
});

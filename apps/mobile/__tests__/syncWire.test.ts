import { skipDirty, toWire, waterSettingsToWire } from '../src/sync/wire';

it('toWire drops local-only columns', () => {
  const local = { id: 'a', amountMl: 300, loggedAt: 'x', updatedAt: 'u', deletedAt: null, dirty: true };
  expect(toWire(local)).toEqual({ id: 'a', amountMl: 300, loggedAt: 'x', updatedAt: 'u', deletedAt: null });
});

it('waterSettingsToWire drops id, onboarded, deletedAt and dirty', () => {
  const local = {
    id: 'default',
    dailyGoalMl: 2000,
    wakeTime: '08:00',
    sleepTime: '23:00',
    intervalMinutes: 90,
    cupSizesMl: [200],
    enabled: true,
    onboarded: true,
    updatedAt: 'u',
    deletedAt: null,
    dirty: true,
  };
  expect(waterSettingsToWire(local)).toEqual({ dailyGoalMl: 2000, wakeTime: '08:00', sleepTime: '23:00', intervalMinutes: 90, cupSizesMl: [200], enabled: true, updatedAt: 'u' });
});

it('skipDirty keeps pulled rows except those changed locally and not yet pushed', () => {
  const pulled = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  expect(skipDirty(pulled, new Set(['b']))).toEqual([{ id: 'a' }, { id: 'c' }]);
});

import type { Reminder } from '@ilac/shared';

jest.mock('expo-notifications', () => ({
  SchedulableTriggerInputTypes: { DATE: 'date' },
  cancelAllScheduledNotificationsAsync: jest.fn(async () => undefined),
  scheduleNotificationAsync: jest.fn(async () => 'id'),
}));

const reminders: Reminder[] = [
  { key: 'med:m1:2026-12-16T05:00:00.000Z', kind: 'med', at: new Date('2026-12-16T05:00:00Z'), medicationId: 'm1', scheduledAt: '2026-12-16T05:00:00.000Z' },
  { key: 'water:2026-12-16T06:00:00.000Z', kind: 'water', at: new Date('2026-12-16T06:00:00Z') },
  { key: 'keepalive', kind: 'keepalive', at: new Date('2026-12-16T06:01:00Z') },
];
const text = (r: Reminder) => ({ title: r.kind, body: r.key });

beforeEach(() => jest.clearAllMocks());

it('cancels everything, then schedules each reminder in order with its key and channel', async () => {
  const Notifications = jest.requireMock('expo-notifications');
  const { scheduleReminders } = require('../src/notifications/schedule');
  await expect(scheduleReminders(reminders, text)).resolves.toBe(3);

  expect(Notifications.cancelAllScheduledNotificationsAsync.mock.invocationCallOrder[0]).toBeLessThan(
    Notifications.scheduleNotificationAsync.mock.invocationCallOrder[0],
  );
  const calls = Notifications.scheduleNotificationAsync.mock.calls.map(([req]: [any]) => req);
  expect(calls.map((c: any) => c.identifier)).toEqual(reminders.map((r) => r.key));
  expect(calls[0]).toMatchObject({
    content: { title: 'med', data: { kind: 'med', medicationId: 'm1', scheduledAt: '2026-12-16T05:00:00.000Z' } },
    trigger: { type: 'date', date: reminders[0]!.at, channelId: 'medication', delivery: 'alarmClock' },
  });
  expect(calls[1].trigger).toMatchObject({ channelId: 'water', delivery: 'bestEffort' });
});

it('without channels, schedules on the default channel (no channelId)', async () => {
  const Notifications = jest.requireMock('expo-notifications');
  const { scheduleReminders } = require('../src/notifications/schedule');
  await scheduleReminders(reminders, text, false);
  const triggers = Notifications.scheduleNotificationAsync.mock.calls.map(([req]: [any]) => req.trigger);
  expect(triggers.every((t: any) => t.channelId === undefined)).toBe(true);
  expect(triggers).toHaveLength(3);
});

it('does nothing on web', async () => {
  const Notifications = jest.requireMock('expo-notifications');
  let result: number | undefined;
  await jest.isolateModulesAsync(async () => {
    jest.doMock('react-native', () => ({ Platform: { OS: 'web' } }));
    const { scheduleReminders } = require('../src/notifications/schedule');
    result = await scheduleReminders(reminders, text);
  });
  expect(result).toBe(0);
  expect(Notifications.cancelAllScheduledNotificationsAsync).not.toHaveBeenCalled();
  expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
});

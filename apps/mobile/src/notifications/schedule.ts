import type { Reminder } from '@ilac/shared';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export type ReminderText = (r: Reminder) => { title: string; body: string };

/** Replaces every scheduled notification with `reminders` (identifier = reminder.key). Web has no local notifications. */
export async function scheduleReminders(reminders: Reminder[], text: ReminderText, useChannels = true): Promise<number> {
  if (Platform.OS === 'web') return 0;
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const r of reminders) {
    await Notifications.scheduleNotificationAsync({
      identifier: r.key,
      content: { ...text(r), data: { kind: r.kind, medicationId: r.medicationId, scheduledAt: r.scheduledAt } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: r.at,
        channelId: useChannels ? (r.kind === 'water' ? 'water' : 'medication') : undefined,
        // Doses must ring on time even in battery saving; water reminders may drift a little.
        delivery: r.kind === 'med' ? 'alarmClock' : 'bestEffort',
      },
    });
  }
  return reminders.length;
}

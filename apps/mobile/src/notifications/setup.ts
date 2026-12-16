import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import i18n from '@/src/i18n';

let configured = false;
let channels = false;

/** Whether our Android channels exist; when not, notifications go to the default channel. */
export const channelsReady = () => channels;

/** Channels + foreground display; asks for permission only when `ask`. Returns whether notifications are allowed. */
export async function setupNotifications(ask: boolean): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (!configured) {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
    });
    if (Platform.OS === 'android') {
      // Expo Go on some phones (seen on Samsung) rejects channel creation; reminders then use the default channel.
      try {
        await Notifications.setNotificationChannelAsync('medication', { name: i18n.t('notifications.channelMedication'), importance: Notifications.AndroidImportance.HIGH });
        await Notifications.setNotificationChannelAsync('water', { name: i18n.t('notifications.channelWater'), importance: Notifications.AndroidImportance.DEFAULT });
        channels = true;
      } catch (e) {
        console.warn('notification channels unavailable, using the default channel', e);
      }
    }
    configured = true;
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted || !ask) return current.granted;
  return (await Notifications.requestPermissionsAsync()).granted;
}

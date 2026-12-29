import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { PlannedNotification } from '@/domain/reminders';

export const notificationsSupported = true;

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export const requestPermission = async (): Promise<boolean> => {
  if (Platform.OS === 'android') {
    // Android 13+ only shows the system prompt once a channel exists.
    await Notifications.setNotificationChannelAsync('default', { name: 'Reminders', importance: Notifications.AndroidImportance.DEFAULT });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
};

export const schedule = async (plan: PlannedNotification[]) => {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!(await Notifications.getPermissionsAsync()).granted) return;
  for (const n of plan) {
    const date = n.date ? new Date(`${n.date}T00:00:00`) : null;
    date?.setHours(n.hour, n.minute);
    if (date && date.getTime() <= Date.now()) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: n.id,
      content: { title: n.title, body: n.body },
      trigger: date
        ? { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: 'default' }
        : n.weekday
        ? { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: n.weekday, hour: n.hour, minute: n.minute, channelId: 'default' }
        : { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: n.hour, minute: n.minute, channelId: 'default' },
    });
  }
};

export const notifyNow = async (title: string, body: string) => {
  if (!(await Notifications.getPermissionsAsync()).granted) return;
  await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: null });
};

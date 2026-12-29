import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { diffSchedule, type Due } from '@/logic/reminders';

export const notificationsSupported = Platform.OS !== 'web';
const DAILY_ID = 'dayflow-daily';

if (notificationsSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

type WebNotification = { permission: string; requestPermission(): Promise<string>; new (title: string, options: object): unknown };
const web = () => (Platform.OS === 'web' ? (globalThis as unknown as { Notification?: WebNotification }).Notification : undefined);

export const canAlert = () => notificationsSupported || !!web();

export async function requestPermission(): Promise<boolean> {
  const browser = web();
  if (browser) return (browser.permission === 'granted' ? browser.permission : await browser.requestPermission()) === 'granted';
  if (!notificationsSupported) return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('reminders', { name: 'Reminders', importance: Notifications.AndroidImportance.HIGH });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

export const permissionGranted = async () =>
  web() ? web()!.permission === 'granted' : notificationsSupported && (await Notifications.getPermissionsAsync()).granted;

/** Browser alert for a reminder that comes due while the web app is open. Phones use scheduled ones. */
export function showWebAlert(due: Due) {
  const browser = web();
  if (browser?.permission === 'granted') new browser(due.title, { body: due.body, tag: due.id });
}

let running: Promise<void> = Promise.resolve();

/** Makes the phone's pending notifications match the plan. Calls queue, so they can't double-schedule. */
export function syncSchedule(plan: Due[], daily: boolean) {
  if (!notificationsSupported) return running;
  running = running.then(async () => {
    if (!(await permissionGranted())) return;
    const existing = (await Notifications.getAllScheduledNotificationsAsync()).map((n) => n.identifier);
    const { cancel, add } = diffSchedule(existing, plan);
    for (const id of cancel) await Notifications.cancelScheduledNotificationAsync(id);
    for (const { identifier, due } of add) {
      await Notifications.scheduleNotificationAsync({
        identifier,
        content: { title: due.title, body: due.body, data: { kind: due.kind, id: due.sourceId } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: due.at, channelId: 'reminders' },
      });
    }
    // The previous release scheduled its daily reminder without an identifier.
    for (const id of existing) if (!id.startsWith('df:') && id !== DAILY_ID) await Notifications.cancelScheduledNotificationAsync(id);
    if (!daily) await Notifications.cancelScheduledNotificationAsync(DAILY_ID);
    else if (!existing.includes(DAILY_ID)) {
      await Notifications.scheduleNotificationAsync({
        identifier: DAILY_ID,
        content: { title: 'DAYFLOW', body: 'Take a minute to look at today’s plan.' },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: 8, minute: 0, channelId: 'reminders' },
      });
    }
  }).catch(() => {});
  return running;
}

/** Removes everything pending, e.g. on sign-out, so the next person gets none of it. */
export async function clearSchedule() {
  if (notificationsSupported) await Notifications.cancelAllScheduledNotificationsAsync();
}

export function onNotificationTap(open: (kind: string, id: string) => void) {
  if (!notificationsSupported) return () => {};
  const sub = Notifications.addNotificationResponseReceivedListener((r) => {
    const data = r.notification.request.content.data as { kind?: string; id?: string };
    if (data.kind && data.id) open(data.kind, data.id);
  });
  return () => sub.remove();
}

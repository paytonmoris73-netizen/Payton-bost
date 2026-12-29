export interface NotificationPrefs {
  dailyDrop: boolean;
  times: string[];
  challengeReminder: boolean;
  challengeTime: string;
  circleWeekly: boolean;
  achievements: boolean;
  weeklyRecap: boolean;
}

export const REMINDER_TIMES = ['08:00', '12:30', '18:00', '20:30'];
export const MAX_DROP_TIMES = 2;

export const defaultNotificationPrefs = (): NotificationPrefs => ({
  dailyDrop: false,
  times: ['08:00'],
  challengeReminder: false,
  challengeTime: '18:00',
  circleWeekly: false,
  achievements: false,
  weeklyRecap: false,
});

export interface PlannedNotification {
  id: string;
  title: string;
  body: string;
  hour: number;
  minute: number;
  /** 1 = Sunday … 7 = Saturday; omitted means daily. */
  weekday?: number;
}

const at = (time: string) => {
  const [hour, minute] = time.split(':').map(Number);
  return { hour, minute };
};

/** Every scheduled notification, derived from the user's choices. Nothing is on by default. */
export const planNotifications = (p: NotificationPrefs, hasCircles: boolean): PlannedNotification[] => {
  const plan: PlannedNotification[] = [];
  if (p.dailyDrop) {
    p.times.slice(0, MAX_DROP_TIMES).forEach((t) =>
      plan.push({ id: `drop-${t}`, title: 'Your Daily Drop is ready', body: 'A small win, whenever it suits you.', ...at(t) }),
    );
  }
  if (p.challengeReminder)
    plan.push({ id: 'challenge', title: 'Your challenges', body: 'Got a few minutes? Pick one and make today count.', ...at(p.challengeTime) });
  if (p.circleWeekly && hasCircles)
    plan.push({ id: 'circles', title: 'Your Circle this week', body: 'See how everyone is getting on.', weekday: 2, ...at('17:00') });
  if (p.weeklyRecap)
    plan.push({ id: 'recap', title: 'Your week on STREAKUP', body: 'Take a look at the momentum you built.', weekday: 1, ...at('18:30') });
  return plan;
};

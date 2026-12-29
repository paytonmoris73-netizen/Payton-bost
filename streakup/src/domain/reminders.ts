export interface NotificationPrefs {
  dailyDrop: boolean;
  times: string[];
  challengeReminder: boolean;
  challengeTime: string;
  circleWeekly: boolean;
  achievements: boolean;
  weeklyRecap: boolean;
  weeklyMission: boolean;
  /** A one-off reminder for today's chosen mission. */
  mission: { dateKey: string; time: string; title: string } | null;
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
  weeklyMission: false,
  mission: null,
});

export interface PlannedNotification {
  id: string;
  title: string;
  body: string;
  hour: number;
  minute: number;
  /** 1 = Sunday … 7 = Saturday; omitted means daily. */
  weekday?: number;
  /** A single date instead of a repeat. */
  date?: string;
}

export interface ReminderContext {
  hasCircles: boolean;
  joinedWeekly?: boolean;
  custom?: { id: string; title: string; frequency: string; reminderTime?: string | null; archived?: boolean; createdOn?: string }[];
  today?: string;
}

const at = (time: string) => {
  const [hour, minute] = time.split(':').map(Number);
  return { hour, minute };
};

/** Every scheduled notification, derived from the user's choices. Nothing is on by default. */
export const planNotifications = (p: NotificationPrefs, context: ReminderContext): PlannedNotification[] => {
  const { hasCircles } = context;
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
  if (p.weeklyMission && context.joinedWeekly)
    plan.push({ id: 'weekly', title: 'Your weekly mission', body: 'There’s still time this week, if you’d like.', weekday: 5, ...at('17:30') });
  if (p.mission && (!context.today || p.mission.dateKey >= context.today))
    plan.push({ id: 'mission', title: 'Your mission for today', body: p.mission.title, date: p.mission.dateKey, ...at(p.mission.time) });
  for (const c of context.custom ?? []) {
    if (!c.reminderTime || c.archived) continue;
    const base = { title: 'Your challenge', body: c.title, ...at(c.reminderTime) };
    if (c.frequency === 'weekly')
      plan.push({ ...base, id: c.id, weekday: new Date(`${c.createdOn ?? '2026-01-05'}T12:00:00Z`).getUTCDay() + 1 });
    else if (c.frequency === 'weekdays') [2, 3, 4, 5, 6].forEach((weekday) => plan.push({ ...base, id: `${c.id}-${weekday}`, weekday }));
    else if (c.frequency !== 'once') plan.push({ ...base, id: c.id });
    else if (c.createdOn) plan.push({ ...base, id: c.id, date: c.createdOn });
  }
  // Operating systems cap pending notifications; keep well under.
  return plan.slice(0, 40);
};

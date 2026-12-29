import { Bell, Moon } from '@/components/icons';
import { View } from 'react-native';
import { Chip, Notice, Toggle } from '@/components/Controls';
import { Button } from '@/components/Button';
import { router } from 'expo-router';
import { Glass } from '@/components/Glass';
import { Header, Screen, Section } from '@/components/Screen';
import { Text } from '@/components/Text';
import { dayName } from '@/domain/dates';
import { MAX_DROP_TIMES, REMINDER_TIMES, type NotificationPrefs } from '@/domain/reminders';
import { MAX_REST_WEEKDAYS, restWeekdaysOn } from '@/domain/streaks';
import { notificationsSupported, requestPermission } from '@/services/notifications';
import { useStore } from '@/store';
import { useToday } from '@/store/hooks';
import { confirm, toast } from '@/store/ui';
import { space } from '@/theme';

type Flag = 'dailyDrop' | 'challengeReminder' | 'circleWeekly' | 'achievements' | 'weeklyRecap' | 'weeklyMission';

const OPTIONS: { key: Flag; title: string; detail: string }[] = [
  { key: 'dailyDrop', title: 'Daily Drop', detail: 'When today’s challenge is ready' },
  { key: 'challengeReminder', title: 'Challenge reminder', detail: 'One optional nudge a day' },
  { key: 'weeklyMission', title: 'Weekly mission update', detail: 'Fridays, if you’ve joined one' },
  { key: 'circleWeekly', title: 'Circle weekly update', detail: 'Mondays' },
  { key: 'achievements', title: 'Achievements', detail: 'When you unlock a badge' },
  { key: 'weeklyRecap', title: 'Weekly recap', detail: 'Sunday evenings' },
];

export default function NotificationSettings() {
  const prefs = useStore((s) => s.notifications);
  const rest = useStore((s) => s.rest);
  const update = useStore((s) => s.updateNotifications);
  const restDays = restWeekdaysOn(rest, useToday());

  const enable = (key: Flag, value: boolean) => {
    if (!value) return update({ [key]: false } as Partial<NotificationPrefs>);
    // Explain first; the system prompt only appears after this.
    confirm({
      title: 'Allow notifications?',
      message: 'STREAKUP only sends what you switch on here, and you can turn it off at any time.',
      confirm: 'Continue',
      cancel: 'Not now',
      onConfirm: () =>
        void requestPermission()
          .then((granted) => (granted ? update({ [key]: true } as Partial<NotificationPrefs>) : toast('Notifications are blocked in your device settings')))
          .catch(() => toast('Couldn’t set up notifications on this device')),
    });
  };

  const toggleDay = (day: number) => {
    const next = restDays.includes(day) ? restDays.filter((d) => d !== day) : [...restDays, day];
    if (next.length > MAX_REST_WEEKDAYS) return toast(`Up to ${MAX_REST_WEEKDAYS} rest days a week`);
    useStore.getState().setRestDays(next);
  };

  const toggleTime = (t: string) => {
    const times = prefs.times.includes(t) ? prefs.times.filter((x) => x !== t) : [...prefs.times, t].slice(-MAX_DROP_TIMES);
    if (times.length) update({ times });
  };

  return (
    <Screen>
      <Header title="Notifications and rest" back />
      {notificationsSupported ? null : <Notice icon={Bell}>Scheduled notifications work in the iOS and Android app, not on the web.</Notice>}
      <Glass>
        {OPTIONS.map((o, i) => (
          <Toggle key={o.key} title={o.title} detail={o.detail} value={prefs[o.key]} onChange={(v) => enable(o.key, v)} disabled={!notificationsSupported} last={i === OPTIONS.length - 1} />
        ))}
      </Glass>
      <Section title="Daily Drop times">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {REMINDER_TIMES.map((t) => <Chip key={t} label={t} selected={prefs.times.includes(t)} onPress={() => toggleTime(t)} />)}
        </View>
      </Section>
      <Section title="Challenge reminder time">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {REMINDER_TIMES.map((t) => <Chip key={t} label={t} selected={prefs.challengeTime === t} onPress={() => update({ challengeTime: t })} />)}
        </View>
      </Section>
      <Button variant="secondary" label="Plan a break or a rest day" onPress={() => router.push('/flex')} />
      <Text variant="caption">Reminders for your own challenges are set on each challenge.</Text>
      <Section title="Scheduled rest days">
        <Text variant="caption">Rest days never break your streak. Changes apply from today, so past days stay as they were.</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {[1, 2, 3, 4, 5, 6, 0].map((d) => <Chip key={d} label={dayName(d).slice(0, 3)} icon={restDays.includes(d) ? Moon : undefined} selected={restDays.includes(d)} onPress={() => toggleDay(d)} />)}
        </View>
      </Section>
    </Screen>
  );
}

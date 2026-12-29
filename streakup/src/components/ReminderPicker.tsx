import { StyleSheet, View } from 'react-native';
import { toDateKey } from '@/domain/dates';
import { REMINDER_TIMES } from '@/domain/reminders';
import { notificationsSupported, requestPermission } from '@/services/notifications';
import { useStore } from '@/store';
import { toast } from '@/store/ui';
import { space } from '@/theme';
import { Chip } from './Controls';
import { Text } from './Text';

/** Optional one-off nudge for today's chosen mission. */
export function ReminderPicker({ title }: { title: string }) {
  const mission = useStore((s) => s.notifications.mission);
  if (!notificationsSupported) return null;
  const today = toDateKey();
  const now = new Date();
  const later = REMINDER_TIMES.filter((t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) > now.getHours() * 60 + now.getMinutes());
  if (!later.length) return null;

  const pick = async (time: string) => {
    const off = mission?.dateKey === today && mission.time === time;
    if (!off && !(await requestPermission())) return toast('Notifications are blocked in your device settings');
    useStore.getState().updateNotifications({ mission: off ? null : { dateKey: today, time, title } });
    toast(off ? 'Reminder removed' : `Reminder set for ${time}`);
  };

  return (
    <View style={{ gap: space.sm }}>
      <Text variant="label">Remind me today</Text>
      <View style={styles.row}>
        {later.map((t) => <Chip key={t} label={t} selected={mission?.dateKey === today && mission.time === t} onPress={() => void pick(t)} />)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm } });

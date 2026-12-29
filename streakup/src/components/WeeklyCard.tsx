import { View, type StyleProp, type ViewStyle } from 'react-native';
import { shortDate, weekKey } from '@/domain/dates';
import type { WeeklyChallenge } from '@/domain/types';
import { weekEnd, weeklyProgress, weeklyStatus } from '@/domain/weekly';
import { useStore } from '@/store';
import { useToday } from '@/store/hooks';
import { toast } from '@/store/ui';
import { color, space } from '@/theme';
import { Button } from './Button';
import { ProgressBar } from './Controls';
import { Glass } from './Glass';
import { Text } from './Text';

export function WeeklyCard({ weekly, style }: { weekly: WeeklyChallenge; style?: StyleProp<ViewStyle> }) {
  const week = weekKey(useToday());
  const joined = useStore((s) => s.joinedWeekly);
  const completions = useStore((s) => s.completions);
  const status = weeklyStatus(weekly, joined, completions, week, week);
  const done = Math.min(weekly.target, weeklyProgress(weekly, completions, week));
  return (
    <Glass style={[{ gap: space.sm }, style]}>
      <Text variant="overline">{shortDate(week)} – {shortDate(weekEnd(week))} · {weekly.reward} pts</Text>
      <Text variant="heading">{weekly.title}</Text>
      <Text variant="caption" style={{ minHeight: 32 }}>{weekly.description}</Text>
      {status === 'available' ? (
        <Button small variant="secondary" label="Join this week" onPress={() => { useStore.getState().joinWeekly(weekly.id); toast(`Joined ${weekly.title}`); }} />
      ) : (
        <View style={{ gap: 6, minHeight: 36, justifyContent: 'center' }}>
          <ProgressBar value={done / weekly.target} tint={status === 'completed' ? color.success : color.violet} />
          <Text variant="caption" tone={status === 'completed' ? 'success' : 'dim'}>
            {status === 'completed' ? 'Completed' : `In progress · ${done} of ${weekly.target}`}
          </Text>
        </View>
      )}
    </Glass>
  );
}

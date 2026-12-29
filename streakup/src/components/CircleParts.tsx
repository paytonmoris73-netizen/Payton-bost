import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { toDateKey, weekKey } from '@/domain/dates';
import type { Circle } from '@/domain/types';
import { weeklyById } from '@/domain/weekly';
import { CIRCLE_LOOKS } from '@/theme';

export function CircleCover({ look, style, children }: { look: number; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  return (
    <LinearGradient colors={CIRCLE_LOOKS[look % CIRCLE_LOOKS.length]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={style}>
      {children}
    </LinearGradient>
  );
}

/** Shared goal = the weekly target for each member; extra effort by one doesn't cover another. */
export const circleProgress = (circle: Circle) => {
  const week = weekKey(toDateKey());
  const weekly = circle.weekly?.weekKey === week ? weeklyById(circle.weekly.weeklyId) : undefined;
  if (!weekly) return null;
  const goal = weekly.target * circle.members.length;
  const counts = Object.fromEntries(circle.members.map((m) => [m.uid, m.weekKey === week ? m.weekCount : 0]));
  const done = circle.members.reduce((n, m) => n + Math.min(weekly.target, counts[m.uid]), 0);
  return { weekly, goal, done, counts, ratio: goal ? done / goal : 0, finished: circle.members.filter((m) => counts[m.uid] >= weekly.target) };
};

import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { LIBRARY } from '@/data/challenges';
import { dailyDrop } from '@/domain/dailyDrop';
import { toDateKey } from '@/domain/dates';
import { streakStats, weekMomentum } from '@/domain/streaks';
import { findChallenge, useStore } from '.';

/** Today's date key; rolls over at midnight and when the app returns to the foreground. */
export const useToday = () => {
  const [today, setToday] = useState(toDateKey);
  useEffect(() => {
    const check = () => setToday(toDateKey());
    const timer = setInterval(check, 30_000);
    const sub = AppState.addEventListener('change', check);
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);
  return today;
};

export const useStats = () => {
  const today = useToday();
  const completions = useStore((s) => s.completions);
  const rest = useStore((s) => s.rest);
  return useMemo(
    () => ({ today, stats: streakStats(completions, rest, today), week: weekMomentum(completions, rest, today) }),
    [completions, rest, today],
  );
};

export const useDailyDrop = () => {
  const today = useToday();
  const override = useStore((s) => s.dropOverride);
  const interests = useStore((s) => s.profile.interests);
  const timePref = useStore((s) => s.profile.timePref);
  const custom = useStore((s) => s.custom);
  return (
    (override?.dateKey === today ? findChallenge(custom, override.challengeId) : undefined) ??
    dailyDrop(LIBRARY, today, interests, timePref)
  );
};

export const useChallenge = (id: string | undefined) => {
  const custom = useStore((s) => s.custom);
  return id ? findChallenge(custom, id) : undefined;
};

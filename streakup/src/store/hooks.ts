import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { levelFor } from '@/domain/levels';
import { toDateKey } from '@/domain/dates';
import { totalPoints } from '@/domain/rewards';
import { streakStats, weekMomentum } from '@/domain/streaks';
import type { Challenge, DailyDrop, Level } from '@/domain/types';
import { dropFor, findChallenge, ledgerOf, useStore } from '.';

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

export const useRewards = () => {
  const completions = useStore((s) => s.completions);
  const joinedWeekly = useStore((s) => s.joinedWeekly);
  const unlocked = useStore((s) => s.unlocked);
  return useMemo(() => {
    const ledger = ledgerOf({ completions, joinedWeekly, unlocked });
    const points = totalPoints(ledger);
    return { ledger, points, ...levelFor(points) };
  }, [completions, joinedWeekly, unlocked]);
};

export const useDailyDrop = (): { drop: DailyDrop; options: { tier: Level; challenge: Challenge }[]; selected: Challenge | null } => {
  const today = useToday();
  const stored = useStore((s) => s.drops.find((d) => d.dateKey === today));
  const custom = useStore((s) => s.custom);
  // Fix today's offer the first time it is shown, so it doesn't shift as history changes.
  useEffect(() => useStore.getState().ensureDrop(), [today]);
  const drop = stored ?? dropFor(useStore.getState(), today);
  const options = (['quick', 'standard', 'stretch'] as const)
    .map((tier) => ({ tier, challenge: findChallenge(custom, drop.ids[tier])! }))
    .filter((o) => !!o.challenge);
  return { drop, options, selected: (drop.selectedId && findChallenge(custom, drop.selectedId)) || null };
};

export const useChallenge = (id: string | undefined) => {
  const custom = useStore((s) => s.custom);
  return id ? findChallenge(custom, id) : undefined;
};

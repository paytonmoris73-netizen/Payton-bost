import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { availability } from '@/domain/engine';
import type { Challenge } from '@/domain/types';
import { useStore } from '@/store';
import { useToday } from '@/store/hooks';
import { toast } from '@/store/ui';
import { color, space } from '@/theme';
import { Button } from './Button';
import { Check, CircleCheck, Pause, Play } from './icons';
import { Text } from './Text';

function Elapsed({ since, target }: { since: number; target: number }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const s = Math.max(0, Math.floor((now - since) / 1000));
  return (
    <Text variant="caption" tone="ice">
      In progress · {s < 3600 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'over an hour'} of about {target} min
    </Text>
  );
}

/** Instructions plus the whole lifecycle: not started, in progress, paused, completed. */
export function MissionPanel({ challenge }: { challenge: Challenge }) {
  const today = useToday();
  const completions = useStore((s) => s.completions);
  const active = useStore((s) => s.active.find((a) => a.challengeId === challenge.id));
  const open = availability(challenge, completions, today);
  const { begin, complete, pause, resume, abandon } = useStore.getState();
  const act = (result: { ok: boolean; reason?: string }) => {
    if (!result.ok) toast(result.reason!);
  };

  return (
    <View style={{ gap: space.md }}>
      <View style={styles.box}>
        <Text variant="overline">How to complete it</Text>
        <Text variant="heading" style={{ fontSize: 17, lineHeight: 25 }}>{challenge.instructions}</Text>
      </View>
      {!open.ok ? (
        <View style={styles.done} accessibilityRole="summary">
          <CircleCheck size={22} color={color.success} weight="fill" />
          <Text variant="heading" tone="success">{open.reason}</Text>
        </View>
      ) : active?.pausedOn ? (
        <>
          <Text variant="caption" tone="ice">Paused. Ready when you are.</Text>
          <Button icon={Play} label="Resume" onPress={() => resume(challenge.id)} />
          <Button variant="ghost" small label="Remove from active" onPress={() => abandon(challenge.id)} />
        </>
      ) : active ? (
        <>
          <Elapsed since={active.startedAt} target={challenge.minutes} />
          <Button icon={Check} label="Complete mission" onPress={() => act(complete(challenge.id))} />
          <View style={styles.row}>
            <Button style={{ flex: 1 }} variant="ghost" small icon={Pause} label="Pause" onPress={() => pause(challenge.id)} />
            <Button style={{ flex: 1 }} variant="ghost" small label="Not now" onPress={() => abandon(challenge.id)} />
          </View>
        </>
      ) : (
        <Button icon={Play} label="Start challenge" onPress={() => act(begin(challenge.id))} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 6, padding: space.lg, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.26)', borderWidth: 1, borderColor: color.line },
  done: { flexDirection: 'row', gap: space.sm, alignItems: 'center', justifyContent: 'center', minHeight: 48, borderRadius: 10, backgroundColor: 'rgba(143,211,174,0.1)' },
  row: { flexDirection: 'row', gap: space.sm },
});

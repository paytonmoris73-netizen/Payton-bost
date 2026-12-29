import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useRef, useState, type ComponentRef } from 'react';
import { Platform, Share, StyleSheet, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { Wordmark } from '@/components/Brand';
import { Button } from '@/components/Button';
import { EmptyState, Toggle } from '@/components/Controls';
import { Glass } from '@/components/Glass';
import { CalendarCheck, Copy, ImageIcon, Send } from '@/components/icons';
import { Header, Screen, Section } from '@/components/Screen';
import { Text } from '@/components/Text';
import { categoryById } from '@/data/categories';
import { longDate } from '@/domain/dates';
import { dailyRecap, recapLines, type RecapChoices } from '@/domain/recap';
import { useStore } from '@/store';
import { useRewards, useStats } from '@/store/hooks';
import { toast } from '@/store/ui';
import { color, space } from '@/theme';

const CHOICES: [keyof RecapChoices, string][] = [
  ['missions', 'Missions and minutes'],
  ['titles', 'Mission names'],
  ['points', 'Points'],
  ['streak', 'Streak'],
  ['achievements', 'Achievements'],
];

export default function RecapScreen() {
  const { today, stats } = useStats();
  const completions = useStore((s) => s.completions);
  const unlocked = useStore((s) => s.unlocked);
  const under13 = useStore((s) => s.profile.ageBand === 'under13');
  const { ledger, current } = useRewards();
  const [show, setShow] = useState<RecapChoices>({ missions: true, titles: false, points: true, streak: true, achievements: true });
  const card = useRef<ComponentRef<typeof View>>(null);
  const recap = dailyRecap(today, completions, ledger, unlocked);
  const lines = recapLines(recap, stats.current, show);
  const message = `My day on STREAKUP\n${lines.join('\n')}`;

  if (!recap.missions.length) {
    return (
      <Screen>
        <Header title="Daily recap" back />
        <EmptyState icon={CalendarCheck} title="Nothing to recap yet" message="Complete a mission and today’s recap builds itself." action={<Button label="Go to Today" onPress={() => router.replace('/today')} />} />
      </Screen>
    );
  }

  const copy = () => Clipboard.setStringAsync(message).then(() => toast('Recap copied'));
  const send = async () => {
    try {
      await Share.share({ message });
    } catch {
      await copy();
    }
  };
  const image = async () => {
    try {
      if (!(await Sharing.isAvailableAsync())) return toast('Image sharing isn’t available here');
      await Sharing.shareAsync(await captureRef(card, { format: 'png', quality: 1 }), { mimeType: 'image/png' });
    } catch {
      toast('Couldn’t create the image. Try sending it as text.');
    }
  };

  return (
    <Screen maxWidth={480}>
      <Header title="Daily recap" subtitle={longDate(today)} back />
      <Glass style={{ gap: space.sm }}>
        <Text variant="heading">{recap.missions.length} completed · {recap.points} points · {recap.minutes} minutes</Text>
        {recap.missions.map((m) => <Text key={m.id} variant="caption">{m.title} · {categoryById(m.category).label}</Text>)}
        <Text variant="caption">Categories: {recap.categories.map((c) => categoryById(c).label).join(', ')}</Text>
        {recap.achievements.map((a) => <Text key={a} variant="caption" tone="ice">Unlocked: {a}</Text>)}
        <Text variant="caption">Level {current.level} · {current.name} · {stats.current}-day streak</Text>
      </Glass>

      {under13 ? null : (
        <>
          <Section title="Share card">
            <View ref={card} collapsable={false} style={styles.card}>
              <Wordmark size={15} />
              <Text variant="caption">{longDate(today)}</Text>
              <View style={{ gap: 4 }}>
                {lines.length ? lines.map((l, i) => <Text key={i} variant="heading">{l}</Text>) : <Text>Choose what to include below.</Text>}
              </View>
            </View>
          </Section>
          <Glass>
            {CHOICES.map(([key, label], i) => (
              <Toggle key={key} title={label} value={show[key]} onChange={(v) => setShow({ ...show, [key]: v })} last={i === CHOICES.length - 1} />
            ))}
          </Glass>
          <Button icon={Send} label="Share recap" disabled={!lines.length} onPress={() => void send()} />
          {Platform.OS !== 'web' ? <Button variant="secondary" icon={ImageIcon} label="Share as image" disabled={!lines.length} onPress={() => void image()} /> : null}
          <Button variant="secondary" icon={Copy} label="Copy text" disabled={!lines.length} onPress={() => void copy()} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, padding: 24, gap: space.lg, backgroundColor: '#15161A', borderWidth: 1, borderColor: color.lineStrong },
});

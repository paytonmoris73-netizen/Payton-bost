import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Icon, Screen, type IconName } from '@/components/ui';
import { CalendarArt } from '@/components/ui/art';
import { useAccent } from '@/state/session';
import { colors, space, type } from '@/theme/tokens';

const PAGES: { icon?: IconName; title: string; body: string }[] = [
  { title: 'Plan smarter.\nLive better.', body: 'Your schedule, tasks and notes, together in one calm place.' },
  { icon: 'checkmark-done-outline', title: 'See what\nmatters today.', body: 'Priorities, due dates and overdue work surface on your dashboard.' },
  { icon: 'repeat-outline', title: 'Build routines\nthat stick.', body: 'Check off daily habits and watch the day fill in.' },
];

export default function Intro() {
  const [page, setPage] = useState(0);
  const accent = useAccent();
  const { icon, title, body } = PAGES[page];
  const next = () => (page < PAGES.length - 1 ? setPage(page + 1) : router.push('/sign-up'));
  return (
    <Screen scroll={false} edges="all">
      <View style={s.hero}>
        <View style={s.art}>{icon ? <Icon name={icon} size={88} color={accent.text} /> : <CalendarArt size={170} />}</View>
        <Text style={s.title} accessibilityRole="header">{title}</Text>
        <Text style={s.body}>{body}</Text>
        <View style={s.dots}>
          {PAGES.map((p, i) => <View key={p.title} style={[s.dot, i === page && { backgroundColor: accent.solid, width: 20 }]} />)}
        </View>
      </View>
      <Button title={page < PAGES.length - 1 ? 'Next' : 'Create account'} variant="glass" onPress={next} />
      <Button title="Skip" variant="text" onPress={() => router.push('/sign-up')} />
    </Screen>
  );
}

const s = StyleSheet.create({
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg },
  art: { height: 180, justifyContent: 'center' },
  title: { ...type.display, color: colors.text, textAlign: 'center' },
  body: { ...type.body, color: colors.textSoft, textAlign: 'center', maxWidth: 320 },
  dots: { flexDirection: 'row', gap: space.sm, marginTop: space.lg },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.borderStrong },
});

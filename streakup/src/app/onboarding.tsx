import { Redirect, router, useLocalSearchParams, type Href } from 'expo-router';
import { Bell, ShieldCheck } from '@/components/icons';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Mark, Wordmark } from '@/components/Brand';
import { Button, Touch } from '@/components/Button';
import { Meta } from '@/components/ChallengeCard';
import { ChallengeArt } from '@/components/ChallengeArt';
import { CATEGORY_ICONS } from '@/components/categoryIcons';
import { Chip, Field, Notice, ProgressBar } from '@/components/Controls';
import { Glass } from '@/components/Glass';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { CATEGORIES, TIER_LABEL } from '@/data/categories';
import { LIBRARY, libraryChallenge } from '@/data/challenges';
import { buildDrop } from '@/domain/engine';
import { toDateKey } from '@/domain/dates';
import { MAX_DROP_TIMES, REMINDER_TIMES } from '@/domain/reminders';
import type { CategoryId, TimePref } from '@/domain/types';
import { ageBandFromYear } from '@/domain/validation';
import { notificationsSupported, requestPermission } from '@/services/notifications';
import { useStore } from '@/store';
import { toast } from '@/store/ui';
import { color, space } from '@/theme';

const TIMES: { id: TimePref; label: string; detail: string }[] = [
  { id: 'few', label: 'A few minutes', detail: 'Short and light' },
  { id: 'ten', label: 'Around 10 minutes', detail: 'A comfortable daily slot' },
  { id: 'twenty', label: 'Around 20 minutes', detail: 'Room to go deeper' },
  { id: 'flexible', label: 'Flexible', detail: 'It depends on the day' },
];

const STEPS = 6;

export default function Onboarding() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const savedAge = useStore((s) => s.profile.ageBand);
  const [step, setStep] = useState(0);
  // Read once: finishing below must not trigger this and override where `finish` goes.
  const [returning] = useState(() => useStore.getState().profile.onboarded);
  const [interests, setInterests] = useState<CategoryId[]>([]);
  const [timePref, setTimePref] = useState<TimePref>('flexible');
  const [times, setTimes] = useState<string[]>([]);
  const [year, setYear] = useState('');
  const [yearError, setYearError] = useState<string>();
  const [dropId, setDropId] = useState<string | null>(null);

  const picks = useMemo(() => {
    const drop = buildDrop(LIBRARY, { interests, timePref, completions: [], feedback: {}, dismissed: [], today: toDateKey() }, []);
    return Object.values(drop.ids).map((id) => libraryChallenge(id)!);
  }, [interests, timePref]);
  const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  const forward = () => setStep((s) => s + 1);

  const finish = (chosen: string | null) => {
    const now = Number(toDateKey().slice(0, 4));
    useStore.getState().finishOnboarding({ interests, timePref, times, dropId: chosen, ageBand: savedAge ?? ageBandFromYear(Number(year), now) });
    router.replace((next ?? '/today') as Href);
  };

  const confirmAge = () => {
    if (!savedAge) {
      const value = Number(year);
      const now = Number(toDateKey().slice(0, 4));
      if (!/^\d{4}$/.test(year) || value < now - 110 || value > now) return setYearError('Enter the four-digit year you were born.');
    }
    forward();
  };

  const enableReminders = async () => {
    if (await requestPermission()) {
      useStore.getState().updateNotifications({ dailyDrop: true, times });
      toast('Daily Drop reminders are on');
    } else toast(notificationsSupported ? 'No problem. You can turn them on later.' : 'Reminders work in the phone app.');
    forward();
  };

  if (returning) return <Redirect href="/today" />;

  return (
    <Screen maxWidth={520}>
      {step > 0 ? (
        <View style={styles.top}>
          <Touch onPress={() => setStep(step - 1)} accessibilityLabel="Previous step"><Text variant="label" tone="dim">Back</Text></Touch>
          <View style={{ flex: 1 }}><ProgressBar value={step / (STEPS - 1)} /></View>
        </View>
      ) : null}

      <Animated.View key={step} entering={FadeInDown.duration(320)} style={{ gap: space.lg }}>
        {step === 0 ? (
          <View style={styles.welcome}>
            <Animated.View entering={FadeIn.duration(700)}><Mark size={112} /></Animated.View>
            <Wordmark size={24} />
            <Text variant="display" style={{ textAlign: 'center' }}>Small wins.{'\n'}Real momentum.</Text>
            <Text style={{ textAlign: 'center', maxWidth: 330, fontSize: 16 }}>
              One small challenge a day, chosen by you, that builds into something you can see.
            </Text>
            <Button label="Make today count" onPress={forward} style={{ alignSelf: 'stretch', marginTop: space.lg }} />
          </View>
        ) : null}

        {step === 1 ? (
          <>
            <Text variant="title">What would you like to improve?</Text>
            <Text>Pick as many as you like.</Text>
            <View style={styles.wrap}>
              {CATEGORIES.map((c) => (
                <Chip key={c.id} label={c.label} icon={CATEGORY_ICONS[c.id]} selected={interests.includes(c.id)} onPress={() => setInterests(toggle(interests, c.id))} />
              ))}
            </View>
            <Button label="Continue" onPress={forward} disabled={!interests.length} />
            <Button variant="ghost" label="Skip" onPress={forward} />
          </>
        ) : null}

        {step === 2 ? (
          <>
            <Text variant="title">How much time feels right?</Text>
            {TIMES.map((t) => (
              <Touch key={t.id} onPress={() => setTimePref(t.id)} accessibilityState={{ selected: timePref === t.id }} aria-selected={timePref === t.id}>
                <Glass style={timePref === t.id ? styles.selected : undefined}>
                  <Text variant="heading">{t.label}</Text>
                  <Text variant="caption">{t.detail}</Text>
                </Glass>
              </Touch>
            ))}
            <Button label="Continue" onPress={forward} />
            <Button variant="ghost" label="Skip" onPress={() => { setTimePref('flexible'); forward(); }} />
          </>
        ) : null}

        {step === 3 ? (
          <>
            <Text variant="title">A gentle reminder?</Text>
            <Text>Reminders tell you when your Daily Drop is ready, so you don’t have to remember to check. Choose up to {MAX_DROP_TIMES} times. Change or switch them off whenever you like.</Text>
            <View style={styles.wrap}>
              {REMINDER_TIMES.map((t) => (
                <Chip key={t} label={t} selected={times.includes(t)} onPress={() => setTimes(times.includes(t) ? toggle(times, t) : [...times, t].slice(-MAX_DROP_TIMES))} />
              ))}
            </View>
            {!notificationsSupported ? <Notice icon={Bell}>Scheduled reminders work in the iOS and Android app, not in the web version.</Notice> : null}
            <Button label="Allow reminders" icon={Bell} onPress={() => void enableReminders()} disabled={!times.length || !notificationsSupported} />
            <Button variant="ghost" label="Not now" onPress={() => { setTimes([]); forward(); }} />
          </>
        ) : null}

        {step === 4 ? (
          <>
            <Text variant="title">Your privacy, first</Text>
            <Glass style={{ gap: space.sm }}>
              <ShieldCheck size={22} color={color.ice} />
              <Text>Your activity is private unless you choose to share it.</Text>
              <Text>No ads run in this version, and no advertising identifiers are collected.</Text>
              <Text>Progress is kept on this device. If you later create an account, it syncs to that account.</Text>
              <Text>Circles and sharing are for ages 13 and up.</Text>
            </Glass>
            {savedAge ? null : (
              <Field label="Year of birth" value={year} onChangeText={(t) => { setYear(t.replace(/\D/g, '').slice(0, 4)); setYearError(undefined); }} keyboardType="number-pad" placeholder="YYYY" error={yearError} hint="Used only to choose the right experience. We keep an age range, not the year." />
            )}
            <Button label="Continue" onPress={confirmAge} />
          </>
        ) : null}

        {step === 5 ? (
          <>
            <Text variant="overline" tone="dim">The Daily Drop</Text>
            <Text variant="title">One fresh challenge, every day</Text>
            <Text>Every day brings three missions: Quick, Standard and Stretch. Choose your first.</Text>
            {picks.map((c) => (
              <Touch key={c.id} onPress={() => setDropId(c.id)} accessibilityState={{ selected: dropId === c.id }} aria-selected={dropId === c.id}>
                <Glass style={[styles.pick, dropId === c.id && styles.selected]}>
                  <ChallengeArt category={c.category} tier={c.tier} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text variant="overline">{TIER_LABEL[c.tier]}</Text>
                    <Text variant="heading">{c.title}</Text>
                    <Text variant="caption">{c.description}</Text>
                    <Meta challenge={c} />
                  </View>
                </Glass>
              </Touch>
            ))}
            <Button label="Start my first day" disabled={!dropId} onPress={() => finish(dropId)} />
            <Button variant="ghost" label="Choose for me" onPress={() => finish(picks[1]!.id)} />
          </>
        ) : null}
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: space.lg, minHeight: 32 },
  welcome: { alignItems: 'center', gap: space.xl, paddingTop: 56 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  selected: { borderColor: color.violet, backgroundColor: 'rgba(155,133,255,0.14)' },
  pick: { flexDirection: 'row', gap: space.md },
});

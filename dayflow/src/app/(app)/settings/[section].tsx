import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Linking, Share, Text, View } from 'react-native';
import { externalConfigured } from '@/assistant';
import { TimeField } from '@/components/forms/pickers';
import { planSummary } from '@/components/plans/Chooser';
import { useUpgrade } from '@/components/plans/Upgrade';
import { Button, Card, Chip, Field, Header, Screen, Section, Toggle, Wrap, text } from '@/components/ui';
import { useConfirm } from '@/components/ui/Sheet';
import { useToast } from '@/components/ui/Toast';
import { errorMessage } from '@/logic/validation';
import { deleteCurrentUser, reauthenticate, resetPassword, usesPassword } from '@/services/auth';
import { canAlert, clearSchedule, notificationsSupported, permissionGranted, requestPermission } from '@/services/notifications';
import { useActions } from '@/state/data';
import { FREE_ACCENTS, usePlan, usePrefs, useSession } from '@/state/session';
import { sendRating } from '@/services/usage';
import { useAdPrivacyOptions } from '@/services/ads';
import { colors, space, type AccentName } from '@/theme/tokens';
import type { AssistantPrefs, BriefingKind, BriefingSection } from '@/types';

function Account() {
  const { profile, saveProfile } = useSession();
  const toast = useToast();
  const [name, setName] = useState(profile?.name ?? '');
  const reset = () => resetPassword(profile!.email).then(() => toast('Password reset email sent.'), (e) => toast(errorMessage(e)));
  return (
    <>
      <Field label="Name" value={name} onChangeText={setName} maxLength={60} />
      <Text style={text.caption}>Signed in as {profile?.email}</Text>
      <Button title="Save" disabled={name.trim() === profile?.name} onPress={() => { saveProfile({ name: name.trim() }); toast('Profile saved.'); }} />
      {usesPassword() && <Button title="Email me a password reset link" variant="glass" onPress={reset} />}
    </>
  );
}

function NotificationSettings() {
  const { profile, saveProfile } = useSession();
  const { prefs, savePrefs } = usePrefs();
  const toast = useToast();
  const [granted, setGranted] = useState<boolean | null>(null);
  useEffect(() => { void permissionGranted().then(setGranted); }, []);

  const allow = async () => {
    const ok = await requestPermission();
    setGranted(ok);
    if (!ok) toast('Allow notifications in your device settings.');
    return ok;
  };
  const daily = async (on: boolean) => {
    if (on && !(await allow())) return;
    saveProfile({ dailyReminder: on });
  };
  const kinds = [['tasks', 'Task reminders'], ['events', 'Event reminders'], ['routines', 'Routine reminders'], ['reminders', 'Custom reminders']] as const;

  return (
    <>
      <Text style={text.body}>
        {!canAlert() ? 'This platform can’t show alerts. Reminders still appear in your notification history.'
          : notificationsSupported ? 'Alerts are scheduled on this device, in its local time. Open DAYFLOW at least once a month to keep repeats scheduled.'
          : 'In the browser, alerts only appear while DAYFLOW is open.'}
      </Text>
      {canAlert() && granted === false && <Button title="Allow notifications" onPress={allow} />}
      {kinds.map(([key, label]) => <Toggle key={key} label={label} value={prefs.notify[key]} onChange={(v) => savePrefs({ notify: { ...prefs.notify, [key]: v } })} />)}
      {notificationsSupported && <Toggle label="Daily plan reminder" hint="Every day at 8:00 AM" value={!!profile?.dailyReminder} onChange={daily} />}
      <Text style={text.caption}>DAYFLOW never sends promotional notifications.</Text>
    </>
  );
}

const ACCENTS: [AccentName, string][] = [['blue', 'Blue'], ['violet', 'Violet'], ['emerald', 'Emerald'], ['rose', 'Rose'], ['amber', 'Amber']];

function Appearance() {
  const { profile, saveProfile } = useSession();
  const { plus } = usePlan();
  const upgrade = useUpgrade();
  return (
    <>
      <Text style={text.body}>DAYFLOW is designed dark-first. Pick the accent light.</Text>
      <Wrap>
        {ACCENTS.map(([a, name]) => {
          const locked = !plus && !FREE_ACCENTS.includes(a);
          return <Chip key={a} label={locked ? `${name} · Plus` : name} active={!locked && (profile?.accent ?? 'blue') === a} onPress={() => (locked ? upgrade('themes') : saveProfile({ accent: a }))} />;
        })}
      </Wrap>
    </>
  );
}

function Privacy() {
  const adChoices = useAdPrivacyOptions();
  const { prefs, savePrefs } = usePrefs();
  const { eraseAll, exportAll } = useActions();
  const confirm = useConfirm();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const needsPassword = usesPassword();

  const run = async (action: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    try {
      await action();
    } catch (e) {
      toast(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = () =>
    confirm({
      title: 'Delete your account?',
      message: 'This permanently removes your tasks, events, notes, routines, reminders, projects, conversations, lists you own and sign-in. It can’t be undone. It doesn’t cancel a store subscription: cancel that in your store account.',
      choices: [{
        label: 'Delete everything', danger: true, run: () => run(async () => {
          // Confirm identity first, so a wrong password can't leave a half-deleted account.
          await reauthenticate(password);
          await clearSchedule();
          await eraseAll();
          await deleteCurrentUser();
        }),
      }],
    });

  return (
    <>
      <Card>
        <Text style={text.heading}>Your data is private</Text>
        <Text style={text.label}>Only your account can read your data. A list is visible to others only after you invite them and they accept. The assistant runs on your device and sends nothing to an AI service unless you switch on an external provider. Weather lookups send the chosen location, not your identity, to Open-Meteo. On phones, Free accounts may see a Google AdMob banner: it is not personalised, and Google receives technical details about the device to deliver it. Plus loads no ads. A copy is kept on this device for offline use and removed when you sign out.</Text>
      </Card>
      {adChoices && <Button title="Ad privacy choices" variant="glass" onPress={adChoices} />}
      <Toggle label="Share usage counts" hint="Off by default. Counts how often upgrade screens, Plus features and ads are opened. No content, no ad targeting." value={prefs.analytics} onChange={(analytics) => savePrefs({ analytics })} />
      <Button title="Export my data" variant="glass" icon="download-outline" busy={busy} onPress={() => run(async () => { await Share.share({ message: await exportAll() }); })} />
      <Text style={[text.heading, { color: colors.danger, marginTop: space.lg }]}>Delete account</Text>
      {needsPassword && <Field label="Confirm your password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" />}
      <Button title="Delete my account" variant="danger" busy={busy} disabled={needsPassword && !password} onPress={remove} />
    </>
  );
}

function Subscription() {
  const plan = usePlan();
  return (
    <>
      <Card>
        <Text style={text.heading}>{plan.plus ? 'DAYFLOW Plus' : 'Free plan'}</Text>
        <Text style={text.body}>{planSummary(plan)}</Text>
      </Card>
      <Button title="Compare plans" variant="glass" onPress={() => router.push('/plans')} />
    </>
  );
}

function Rating() {
  const uid = useSession().user!.uid;
  const toast = useToast();
  const [sent, setSent] = useState(0);
  return (
    <Card>
      <Text style={text.heading}>How is DAYFLOW working for you?</Text>
      <Text style={text.caption}>Optional. Only the number is saved, under your account.</Text>
      <Wrap>
        {[1, 2, 3, 4, 5].map((n) => <Chip key={n} label={`${n} of 5`} active={sent === n} onPress={() => { setSent(n); sendRating(uid, n).then(() => toast('Thank you.'), (e) => toast(errorMessage(e))); }} />)}
      </Wrap>
    </Card>
  );
}

function Help() {
  const toast = useToast();
  const email = process.env.EXPO_PUBLIC_SUPPORT_EMAIL;
  const faq: [string, string][] = [
  
    ['How do I delete one repeat of an event?', 'Open the event from that day, then choose Delete and “Delete only” that date.'],
    ['What happens if Plus ends?', 'Nothing is deleted. Your tasks, notes, events, routines and lists stay, and shared lists keep working. Plus-only tools are marked, and a Plus theme goes back to blue until you return.'],
    ['Is the assistant AI?', 'No. The assistant and daily briefing follow rules on your device. Voice input uses your device or browser, which may send audio to its maker.'],
  ];
  return (
    <>
      {faq.map(([q, a]) => <Card key={q}><Text style={text.heading}>{q}</Text><Text style={text.label}>{a}</Text></Card>)}
      <Rating />
      {email
        ? <Button title="Contact support" variant="glass" onPress={() => Linking.openURL(`mailto:${email}`).catch(() => toast(`Email us at ${email}`))} />
        : <Text style={text.caption}>No support contact is configured for this build.</Text>}
    </>
  );
}

const SECTION_NAMES: [BriefingSection, string][] = [['calendar', 'Today’s calendar'], ['upcoming', 'Upcoming events'], ['priorities', 'Suggested priorities'], ['tasks', 'Tasks'], ['reminders', 'Reminders'], ['routines', 'Routine progress'], ['weather', 'Weather, when available']];
const SCHEDULES: [BriefingKind, string][] = [['morning', 'Morning briefing alert'], ['evening', 'Evening recap alert'], ['weekly', 'Weekly overview alert (Sundays)']];

function AssistantSettings() {
  const { prefs, savePrefs } = usePrefs();
  const { saveProfile } = useSession();
  const { clearChats } = useActions();
  const confirm = useConfirm();
  const toast = useToast();
  const a = prefs.assistant;
  const set = (patch: Partial<AssistantPrefs>) => savePrefs({ assistant: { ...a, ...patch } });
  const schedule = async (kind: BriefingKind, patch: { on?: boolean; time?: string }) => {
    if (patch.on) {
      if (canAlert() && !(await requestPermission())) toast('Allow notifications in your device settings to be alerted.');
      // One morning nudge is enough.
      if (kind === 'morning') saveProfile({ dailyReminder: false });
    }
    set({ notify: { ...a.notify, [kind]: { ...a.notify[kind], ...patch } } });
  };
  return (
    <>
      <Section title="Planning hours" />
      <TimeField label="Day starts" value={a.dayStart} onChange={(dayStart) => dayStart < a.dayEnd ? set({ dayStart }) : toast('The day has to start before it ends.')} />
      <TimeField label="Day ends" value={a.dayEnd} onChange={(dayEnd) => dayEnd > a.dayStart ? set({ dayEnd }) : toast('The day has to end after it starts.')} />
      <Section title="In your briefing" />
      {SECTION_NAMES.map(([key, label]) => <Toggle key={key} label={label} value={a.sections.includes(key)} onChange={(on) => set({ sections: on ? [...a.sections, key] : a.sections.filter((x) => x !== key) })} />)}
      <Section title="Briefing alerts" />
      {SCHEDULES.map(([kind, label]) => (
        <View key={kind} style={{ gap: space.sm }}>
          <Toggle label={label} value={a.notify[kind].on} onChange={(on) => void schedule(kind, { on })} />
          {a.notify[kind].on && <TimeField label="Alert time" value={a.notify[kind].time} onChange={(time) => void schedule(kind, { time })} />}
        </View>
      ))}
      <Section title="Voice" />
      <Toggle label="Read replies aloud" hint="Uses your device’s built-in voice" value={a.spokenReplies} onChange={(spokenReplies) => set({ spokenReplies })} />
      <Section title="Your data" />
      <Toggle label="Save conversation history" hint="Off: new conversations are forgotten when you close the app" value={a.saveHistory} onChange={(saveHistory) => set({ saveHistory })} />
      {externalConfigured
        ? <Toggle label="Use external AI for unsupported requests" hint="Sends the message you typed, and nothing else, to this app’s AI server" value={a.external} onChange={(external) => set({ external })} />
        : <Text style={text.caption}>No external AI is configured. Nothing you type leaves your account.</Text>}
      <Button title="Delete all conversations" variant="danger" onPress={() => confirm({
        title: 'Delete all conversations?', message: 'This can’t be undone. Your tasks, events and notes stay.',
        choices: [{ label: 'Delete conversations', danger: true, run: () => void clearChats().then(() => toast('Conversations deleted.'), (e) => toast(errorMessage(e))) }],
      })} />
    </>
  );
}

const SECTIONS: Record<string, [string, () => ReactNode]> = {
  assistant: ['Assistant', AssistantSettings],
  account: ['Profile & account', Account],
  notifications: ['Notifications', NotificationSettings],
  appearance: ['Appearance', Appearance],
  privacy: ['Privacy & data', Privacy],
  subscription: ['Subscription', Subscription],
  help: ['Help & support', Help],
};

export default function Settings() {
  const { section } = useLocalSearchParams<{ section: string }>();
  const [title, Body] = SECTIONS[section] ?? SECTIONS.account;
  return (
    <Screen>
      <Header title={title} back />
      <Body />
    </Screen>
  );
}

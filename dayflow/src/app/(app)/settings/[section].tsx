import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Linking, Share, Text, View } from 'react-native';
import { Button, Card, Chip, Field, Header, Screen, Toggle, text } from '@/components/ui';
import { useConfirm } from '@/components/ui/Sheet';
import { useToast } from '@/components/ui/Toast';
import { errorMessage } from '@/logic/validation';
import { deleteCurrentUser, reauthenticate, resetPassword, usesPassword } from '@/services/auth';
import { canAlert, clearSchedule, notificationsSupported, permissionGranted, requestPermission } from '@/services/notifications';
import { useActions } from '@/state/data';
import { usePrefs, useSession } from '@/state/session';
import { colors, space, type AccentName } from '@/theme/tokens';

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

function Appearance() {
  const { profile, saveProfile } = useSession();
  return (
    <>
      <Text style={text.body}>DAYFLOW is designed dark-first. Pick the accent light.</Text>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        {(['blue', 'violet'] as AccentName[]).map((a) => <Chip key={a} label={a === 'blue' ? 'Blue' : 'Violet'} active={profile?.accent === a} onPress={() => saveProfile({ accent: a })} />)}
      </View>
    </>
  );
}

function Privacy() {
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
      message: 'This permanently removes your tasks, events, notes, routines, reminders, projects, lists you own and sign-in. It can’t be undone.',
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
        <Text style={text.label}>Only your account can read your data. A list is visible to others only after you invite them and they accept. Nothing is sent to AI. Weather lookups send the chosen location, not your identity, to Open-Meteo. A copy is kept on this device for offline use and removed when you sign out.</Text>
      </Card>
      <Button title="Export my data" variant="glass" icon="download-outline" busy={busy} onPress={() => run(async () => { await Share.share({ message: await exportAll() }); })} />
      <Text style={[text.heading, { color: colors.danger, marginTop: space.lg }]}>Delete account</Text>
      {needsPassword && <Field label="Confirm your password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" />}
      <Button title="Delete my account" variant="danger" busy={busy} disabled={needsPassword && !password} onPress={remove} />
    </>
  );
}

const Subscription = () => (
  <Card>
    <Text style={text.heading}>Free plan</Text>
    <Text style={text.body}>Paid plans aren’t available yet. There is nothing to buy and you will not be charged.</Text>
  </Card>
);

function Help() {
  const toast = useToast();
  const email = process.env.EXPO_PUBLIC_SUPPORT_EMAIL;
  const faq: [string, string][] = [
  
    ['How do I delete one repeat of an event?', 'Open the event from that day, then choose Delete and “Delete only” that date.'],
    ['Is the assistant AI?', 'No. The assistant and daily briefing follow rules on your device and send nothing anywhere.'],
  ];
  return (
    <>
      {faq.map(([q, a]) => <Card key={q}><Text style={text.heading}>{q}</Text><Text style={text.label}>{a}</Text></Card>)}
      {email
        ? <Button title="Contact support" variant="glass" onPress={() => Linking.openURL(`mailto:${email}`).catch(() => toast(`Email us at ${email}`))} />
        : <Text style={text.caption}>No support contact is configured for this build.</Text>}
    </>
  );
}

const SECTIONS: Record<string, [string, () => ReactNode]> = {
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

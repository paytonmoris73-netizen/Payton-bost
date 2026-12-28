import { useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Linking, Share, StyleSheet, Switch, Text, View } from 'react-native';
import { Button, Card, Chip, Field, Header, Screen, text } from '@/components/ui';
import { useConfirm } from '@/components/ui/Sheet';
import { useToast } from '@/components/ui/Toast';
import { errorMessage } from '@/logic/validation';
import { deleteCurrentUser, reauthenticate, resetPassword, usesPassword } from '@/services/auth';
import { notificationsSupported, requestPermission, setDailyReminder } from '@/services/notifications';
import { useActions } from '@/state/data';
import { useAccent, useSession } from '@/state/session';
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
  const accent = useAccent();
  const toast = useToast();
  const toggle = async (on: boolean) => {
    try {
      if (on && !(await requestPermission())) return toast('Allow notifications in your device settings first.');
      await setDailyReminder(on);
      saveProfile({ dailyReminder: on });
    } catch (e) {
      toast(errorMessage(e));
    }
  };
  if (!notificationsSupported) return <Text style={text.body}>Reminders are available in the iOS and Android apps.</Text>;
  return (
    <Card style={s.row}>
      <View style={{ flex: 1 }}>
        <Text style={text.heading}>Daily plan reminder</Text>
        <Text style={text.caption}>Every day at 8:00 AM on this device</Text>
      </View>
      <Switch accessibilityLabel="Daily plan reminder" value={!!profile?.dailyReminder} onValueChange={toggle} trackColor={{ true: accent.solid }} />
    </Card>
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
      message: 'This permanently removes your tasks, events, notes, routines and sign-in. It can’t be undone.',
      choices: [{
        label: 'Delete everything', danger: true, run: () => run(async () => {
          // Confirm identity first, so a wrong password can't leave a half-deleted account.
          await reauthenticate(password);
          await setDailyReminder(false);
          await eraseAll();
          await deleteCurrentUser();
        }),
      }],
    });

  return (
    <>
      <Card>
        <Text style={text.heading}>Your data is private</Text>
        <Text style={text.label}>Database rules only let your own signed-in account read or change your data. Nothing is shared or sent to AI. A copy is kept on this device for offline use and removed when you sign out.</Text>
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
    ['Does DAYFLOW work offline?', 'Yes. Saved data stays readable and changes sync when you reconnect.'],
    ['How do I delete one repeat of an event?', 'Open the event from that day, then choose Delete and “Delete only” that date.'],
    ['Are the weather and briefing real?', 'Not yet. Both are labelled sample data.'],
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

const s = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center' } });

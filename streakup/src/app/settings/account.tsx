import { CloudOff, CloudUpload, Info } from 'lucide-react-native';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { Field, Notice, Row, Segmented } from '@/components/Controls';
import { Glass } from '@/components/Glass';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { backend } from '@/services';
import { useStore } from '@/store';
import { confirm, errorText, toast } from '@/store/ui';
import { space } from '@/theme';

const friendly = (e: unknown) => {
  const code = (e as { code?: string }).code ?? '';
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) return 'Email or password is incorrect.';
  if (code.includes('email-already-in-use')) return 'That email already has an account.';
  if (code.includes('network')) return 'You appear to be offline. Try again when connected.';
  if (code.includes('too-many-requests')) return 'Too many attempts. Wait a little and try again.';
  return errorText(e);
};

export default function Account() {
  const { auth } = backend(() => useStore.getState().circles);
  const account = useStore((s) => s.account);
  const syncState = useStore((s) => s.syncState);
  const ageBand = useStore((s) => s.profile.ageBand);
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!auth || busy) return;
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Enter a valid email address.');
    if (password.length < 8) return setError('Passwords need at least 8 characters.');
    setBusy(true);
    setError(undefined);
    try {
      await (mode === 'in' ? auth.signIn : auth.signUp)(email.trim(), password);
      setPassword('');
      toast(mode === 'in' ? 'Signed in' : 'Account created');
    } catch (e) {
      setError(friendly(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen maxWidth={480}>
      <Header title="Account" back />
      {!auth ? (
        <>
          <Notice icon={CloudOff}>Demo mode. Firebase isn’t configured, so there are no accounts and nothing leaves this device.</Notice>
          <Glass>
            <Text>To enable sign-in and sync, add your Firebase keys as described in the project README.</Text>
          </Glass>
        </>
      ) : ageBand === 'under13' ? (
        <Notice icon={Info}>Accounts are available from age 13. Your progress is saved on this device.</Notice>
      ) : account ? (
        <>
          <Glass>
            <Row title={account.email} detail="Signed in" />
            <Row icon={CloudUpload} title="Sync" detail={syncState === 'syncing' ? 'Syncing…' : syncState === 'error' ? 'Some items are waiting to sync' : 'Up to date'} last />
          </Glass>
          <Button variant="secondary" label="Sync now" busy={syncState === 'syncing'} onPress={() => void useStore.getState().sync()} />
          <Button
            variant="danger"
            label="Delete account"
            onPress={() =>
              confirm({
                title: 'Delete your account?',
                message: 'This permanently removes your account, synced history and Circle memberships.',
                confirm: 'Delete',
                destructive: true,
                onConfirm: () =>
                  void auth.deleteAccount().then(() => { useStore.getState().reset(); toast('Account deleted'); }).catch((e) => toast(friendly(e))),
              })
            }
          />
        </>
      ) : (
        <Glass style={{ gap: space.md }}>
          <Segmented value={mode} onChange={(m) => { setMode(m); setError(undefined); }} options={[{ id: 'in', label: 'Sign in' }, { id: 'up', label: 'Create account' }]} />
          <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" />
          <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" error={error} onSubmitEditing={() => void submit()} />
          <Button label={mode === 'in' ? 'Sign in' : 'Create account'} busy={busy} onPress={() => void submit()} />
        </Glass>
      )}
    </Screen>
  );
}

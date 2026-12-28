import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { errorMessage, isEmail } from '@/logic/validation';
import { resetPassword, signIn, signInWithGoogle, signUp } from '@/services/auth';
import { emulatorHost, missingConfig } from '@/services/firebase';
import { colors, space, type } from '@/theme/tokens';
import { Button, Card, Field, Icon, Screen, text } from '../ui';
import { Logo } from '../ui/art';

export function AuthForm({ mode }: { mode: 'sign-in' | 'sign-up' }) {
  const creating = mode === 'sign-up';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState<'form' | 'google' | null>(null);
  const [message, setMessage] = useState<{ text: string; ok?: boolean } | null>(null);
  const configured = missingConfig.length === 0;

  const run = async (kind: 'form' | 'google', action: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(kind);
    setMessage(null);
    try {
      await action();
    } catch (e) {
      setMessage({ text: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  };

  const submit = () => {
    if (!isEmail(email)) return setMessage({ text: 'Enter a valid email address.' });
    if (creating && password.length < 8) return setMessage({ text: 'Use a password with at least 8 characters.' });
    if (!password) return setMessage({ text: 'Enter your password.' });
    void run('form', () => (creating ? signUp(name, email, password) : signIn(email, password)));
  };

  const forgot = () => {
    if (!isEmail(email)) return setMessage({ text: 'Enter your email above, then tap “Forgot password”.' });
    void run('form', async () => {
      await resetPassword(email);
      setMessage({ text: 'If an account exists, a reset link is on its way.', ok: true });
    });
  };

  return (
    <Screen edges="all">
      <View style={s.hero}>
        <Logo size={56} />
        <Text style={s.word}>DAYFLOW</Text>
        <Text style={s.title} accessibilityRole="header">{creating ? 'Create your account' : 'Welcome back'}</Text>
        <Text style={text.caption}>{creating ? 'Your data stays private to you' : 'Sign in to continue'}</Text>
      </View>

      {!configured && (
        <Card style={{ borderColor: colors.warning }}>
          <Text style={text.heading}>Firebase isn’t configured</Text>
          <Text style={text.label}>Sign-in is unavailable until you add these to dayflow/.env and restart:</Text>
          <Text style={text.caption}>{missingConfig.join('\n')}</Text>
        </Card>
      )}
      {emulatorHost && <Text style={[text.caption, { textAlign: 'center', color: colors.warning }]}>Local Firebase emulator — test data only</Text>}

      {creating && <Field label="Your name" icon="person-outline" value={name} onChangeText={setName} autoComplete="name" maxLength={60} />}
      <Field label="Email address" icon="mail-outline" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" />
      <Field
        label="Password" icon="lock-closed-outline" value={password} onChangeText={setPassword} secureTextEntry={!show}
        autoCapitalize="none" autoComplete={creating ? 'new-password' : 'current-password'} onSubmitEditing={submit}
        right={
          <Pressable onPress={() => setShow(!show)} hitSlop={12} accessibilityRole="button" accessibilityLabel={show ? 'Hide password' : 'Show password'}>
            <Icon name={show ? 'eye-outline' : 'eye-off-outline'} />
          </Pressable>
        }
      />
      {!creating && (
        <Pressable onPress={forgot} accessibilityRole="button" style={{ alignSelf: 'flex-end' }} hitSlop={10}>
          <Text style={text.caption}>Forgot password?</Text>
        </Pressable>
      )}
      {message && <Text style={[text.label, { color: message.ok ? colors.success : colors.danger }]} accessibilityLiveRegion="polite">{message.text}</Text>}

      <Button title={creating ? 'Create Account' : 'Sign In'} onPress={submit} busy={busy === 'form'} disabled={!configured || busy === 'google'} />
      <View style={s.or}><View style={s.line} /><Text style={text.caption}>or</Text><View style={s.line} /></View>
      <Button title="Continue with Google" icon="logo-google" variant="glass" busy={busy === 'google'} disabled={!configured || busy === 'form'} onPress={() => run('google', signInWithGoogle)} />
      <Button title={creating ? 'Already have an account? Sign in' : 'New here? Create an account'} variant="text" onPress={() => router.replace(creating ? '/sign-in' : '/sign-up')} />
    </Screen>
  );
}

const s = StyleSheet.create({
  hero: { alignItems: 'center', gap: space.sm, marginVertical: space.lg },
  word: { ...type.brand, letterSpacing: 6, color: colors.text },
  title: { ...type.title, color: colors.text, marginTop: space.md },
  or: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
});

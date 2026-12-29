import { useState } from 'react';
import { Text, View } from 'react-native';
import { errorMessage } from '@/logic/validation';
import { emailVerified, refreshVerification, sendVerification } from '@/services/lists';
import { space } from '@/theme/tokens';
import { Button, text } from './ui';
import { useToast } from './ui/Toast';

/** Invitations are only shown to a proven address, so nobody can claim yours by signing up with it. */
export function VerifyEmail({ onVerified }: { onVerified?: () => void }) {
  const toast = useToast();
  const [verified, setVerified] = useState(emailVerified);
  if (verified) return null;
  const run = (work: () => Promise<void>) => work().catch((e) => toast(errorMessage(e)));
  return (
    <View style={{ gap: space.sm }}>
      <Text style={text.caption}>Invited to a shared list? Verify your email to see the invitation.</Text>
      <Button title="Send verification email" variant="glass" onPress={() => run(async () => { await sendVerification(); toast('Verification email sent.'); })} />
      <Button title="I’ve verified" variant="text" onPress={() => run(async () => {
        if (!(await refreshVerification())) return toast('Not verified yet. Open the link in the email first.');
        setVerified(true);
        onVerified?.();
      })} />
    </View>
  );
}

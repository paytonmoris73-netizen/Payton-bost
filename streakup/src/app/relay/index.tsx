import { router } from 'expo-router';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { Field } from '@/components/Controls';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { LIBRARY } from '@/data/challenges';
import { parseRelayCode } from '@/domain/relay';

export default function EnterRelayCode() {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();

  const open = () => {
    const id = parseRelayCode(code);
    if (!id || !LIBRARY.some((c) => c.id === id)) return setError('That code doesn’t match a challenge. It looks like SU-FO-SINGLE.');
    router.replace(`/relay/${id}`);
  };

  return (
    <Screen maxWidth={480}>
      <Header title="Relay code" back />
      <Text>Got a challenge from someone? Paste their code or link.</Text>
      <Field label="Relay code" value={code} onChangeText={(t) => { setCode(t); setError(undefined); }} autoCapitalize="characters" autoCorrect={false} placeholder="SU-FO-SINGLE" error={error} onSubmitEditing={open} />
      <Button label="Open challenge" onPress={open} disabled={!code.trim()} />
    </Screen>
  );
}

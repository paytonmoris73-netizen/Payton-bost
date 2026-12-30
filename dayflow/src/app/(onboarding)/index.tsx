import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Chip, Field, Screen, text } from '@/components/ui';
import { useSession } from '@/state/session';
import { colors, space, type } from '@/theme/tokens';

const FOCUS = ['School', 'Work', 'Health', 'Home', 'Family', 'Creativity', 'Fitness', 'Money'];

export default function Personalize() {
  const { profile, saveProfile } = useSession();
  const [name, setName] = useState(profile?.name ?? '');
  const [focus, setFocus] = useState<string[]>(profile?.focus ?? []);
  const toggle = (f: string) => setFocus((all) => (all.includes(f) ? all.filter((x) => x !== f) : [...all, f]));
  return (
    <Screen edges="all">
      <Text style={[type.display, { color: colors.text, marginTop: space.xxl }]} accessibilityRole="header">Make it yours</Text>
      <Text style={text.body}>Optional. You can change all of this later in your profile.</Text>
      <Field label="What should we call you?" value={name} onChangeText={setName} maxLength={60} />
      <Text style={text.heading}>What fills your days?</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {FOCUS.map((f) => <Chip key={f} label={f} active={focus.includes(f)} onPress={() => toggle(f)} />)}
      </View>
      <Button title="Continue" onPress={() => { saveProfile({ name: name.trim(), focus }); router.push('/choose-plan'); }} />
      <Button title="Skip" variant="text" onPress={() => router.push('/choose-plan')} />
    </Screen>
  );
}

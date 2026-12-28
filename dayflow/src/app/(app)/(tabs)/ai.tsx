import { StyleSheet, Text, View } from 'react-native';
import { Card, Chip, Field, Screen, text } from '@/components/ui';
import { Logo } from '@/components/ui/art';
import { useToast } from '@/components/ui/Toast';
import { colors, space, type } from '@/theme/tokens';

const PROMPTS = ['Plan my day', 'Summarize this', 'Create a checklist', 'Study help'];

export default function AI() {
  const toast = useToast();
  const unavailable = () => toast('DAYFLOW AI isn’t connected yet.');
  return (
    <Screen>
      <View style={s.hero}>
        <Logo size={72} />
        <Text style={s.title} accessibilityRole="header">DAYFLOW AI</Text>
        <Text style={text.caption}>Ask. Plan. Create.</Text>
      </View>
      <Card>
        <Text style={text.heading}>Coming in a later milestone</Text>
        <Text style={text.body}>No AI model is connected, so DAYFLOW won’t make up answers. Your tasks, events and notes are not sent anywhere.</Text>
      </Card>
      <Field label="Ask anything… (not available yet)" icon="sparkles-outline" editable={false} />
      <View style={s.prompts}>{PROMPTS.map((p) => <Chip key={p} label={p} onPress={unavailable} />)}</View>
    </Screen>
  );
}

const s = StyleSheet.create({
  hero: { alignItems: 'center', gap: space.sm, paddingVertical: space.xl },
  title: { ...type.title, letterSpacing: 5, color: colors.text },
  prompts: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'center' },
});

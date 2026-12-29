import { Backdrop } from '@/components/ui/Backdrop';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui';
import { Logo, Waves } from '@/components/ui/art';
import { colors, layout, space, type } from '@/theme/tokens';

export default function Welcome() {
  const inset = useSafeAreaInsets();
  return (
    <View style={s.root}>
      <Backdrop />
      <Waves />
      <View style={[s.column, { paddingTop: inset.top + space.xl, paddingBottom: inset.bottom + space.xl }]}>
        <View style={s.hero}>
          <Logo size={120} />
          <Text style={s.word} accessibilityRole="header">DAYFLOW</Text>
          <Text style={s.tag}>Make every day flow.</Text>
        </View>
        <Button title="Get Started" variant="glass" onPress={() => router.push('/intro')} />
        <Button title="Sign In" variant="text" onPress={() => router.push('/sign-in')} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  column: { flex: 1, width: '100%', maxWidth: layout.maxWidth, alignSelf: 'center', paddingHorizontal: space.xl, gap: space.sm },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg },
  word: { fontSize: 32, fontWeight: '300', letterSpacing: 12, color: colors.text, marginRight: -12 },
  tag: { ...type.body, color: colors.textSoft },
});

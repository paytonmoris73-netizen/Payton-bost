import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { PlanChooser } from '@/components/plans/Chooser';
import { Button, Screen, text } from '@/components/ui';
import { colors, space, type } from '@/theme/tokens';

export default function ChoosePlan() {
  const next = () => router.push('/permissions');
  return (
    <Screen edges="all">
      <PlanChooser
        intro={(
          <View style={{ gap: space.sm, marginTop: space.lg }}>
            <Text style={[type.display, { color: colors.text }]} accessibilityRole="header">Two ways to flow</Text>
            <Text style={text.body}>Start free. No payment details needed, and you can change your mind later.</Text>
            <Button title="Skip for now" variant="text" onPress={next} />
          </View>
        )}
        freeAction={{ title: 'Continue with Free', onPress: next }}
      />
    </Screen>
  );
}

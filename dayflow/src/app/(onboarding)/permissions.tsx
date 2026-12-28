import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Icon, Screen, text } from '@/components/ui';
import { useToast } from '@/components/ui/Toast';
import { notificationsSupported, requestPermission, setDailyReminder } from '@/services/notifications';
import { useAccent, useSession } from '@/state/session';
import { colors, space, type } from '@/theme/tokens';

export default function Permissions() {
  const { saveProfile } = useSession();
  const accent = useAccent();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  // Finishing flips the route guard, which lands on the dashboard.
  const finish = (dailyReminder = false) => saveProfile({ onboarded: true, dailyReminder });

  const allow = async () => {
    setBusy(true);
    try {
      const granted = await requestPermission();
      if (granted) await setDailyReminder(true);
      else toast('Notifications are off. You can enable them later in your device settings.');
      finish(granted);
    } catch {
      toast('Couldn’t set up notifications. Try again from Settings.');
      finish();
    }
  };

  return (
    <Screen scroll={false} edges="all">
      <View style={s.hero}>
        <Icon name="notifications-outline" size={72} color={accent.text} />
        <Text style={s.title} accessibilityRole="header">A gentle nudge</Text>
        <Text style={[text.body, { textAlign: 'center' }]}>
          {notificationsSupported
            ? 'Get one reminder at 8:00 AM to look over your day. Nothing else.'
            : 'Reminders are available in the iOS and Android apps.'}
        </Text>
      </View>
      {notificationsSupported && <Button title="Allow notifications" onPress={allow} busy={busy} />}
      <Button title={notificationsSupported ? 'Not now' : 'Open my dashboard'} variant={notificationsSupported ? 'text' : 'primary'} onPress={() => finish()} />
    </Screen>
  );
}

const s = StyleSheet.create({
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg, paddingHorizontal: space.xl },
  title: { ...type.display, color: colors.text },
});

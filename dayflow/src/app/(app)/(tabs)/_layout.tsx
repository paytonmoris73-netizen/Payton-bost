import { router, usePathname } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, Touch, type IconName } from '@/components/ui';
import { useAccent } from '@/state/session';
import { colors, radius } from '@/theme/tokens';

const TABS: { name: string; title: string; on: IconName; off: IconName }[] = [
  { name: 'index', title: 'Home', on: 'home', off: 'home-outline' },
  { name: 'calendar', title: 'Calendar', on: 'calendar', off: 'calendar-outline' },
  { name: 'tasks', title: 'Tasks', on: 'checkbox', off: 'checkbox-outline' },
  { name: 'notes', title: 'Notes', on: 'document-text', off: 'document-text-outline' },
  { name: 'ai', title: 'AI', on: 'sparkles', off: 'sparkles-outline' },
];

export default function TabsLayout() {
  const accent = useAccent();
  const inset = useSafeAreaInsets();
  const path = usePathname();
  return (
    <View style={{ flex: 1 }}>
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        sceneStyle: { backgroundColor: colors.bg },
        tabBarActiveTintColor: accent.text,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: '#12141C', borderColor: colors.border, borderWidth: 1, borderTopWidth: 1, borderTopColor: colors.borderStrong, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, height: 62 + inset.bottom, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title, tabBarIcon: ({ focused, color }) => <Icon name={focused ? t.on : t.off} size={22} color={color as string} /> }} />
      ))}
    </Tabs>
      {path !== '/ai' && (
        <View style={{ position: 'absolute', right: 16, bottom: 74 + inset.bottom }}>
          <Touch accessibilityLabel="Quick Capture" onPress={() => router.push('/capture')} style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: accent.solid, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="add" size={28} color={colors.text} />
          </Touch>
        </View>
      )}
    </View>
  );
}

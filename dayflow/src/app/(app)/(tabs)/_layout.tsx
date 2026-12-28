import { Tabs } from 'expo-router/js-tabs';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/ui';
import { useAccent } from '@/state/session';
import { colors } from '@/theme/tokens';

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
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        sceneStyle: { backgroundColor: colors.bg },
        tabBarActiveTintColor: accent.text,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.bgRaised, borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, height: 62 + inset.bottom, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title, tabBarIcon: ({ focused, color }) => <Icon name={focused ? t.on : t.off} size={22} color={color as string} /> }} />
      ))}
    </Tabs>
  );
}

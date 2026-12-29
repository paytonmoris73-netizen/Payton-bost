import { router, useFocusEffect, usePathname } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useCallback, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, TabSpace, Touch, type IconName } from '@/components/ui';
import { BlurTarget, Frost, useBlurTarget, type Target } from '@/components/ui/Frost';
import { useAccent } from '@/state/session';
import { colors, radius } from '@/theme/tokens';

const TABS: { name: string; title: string; on: IconName; off: IconName }[] = [
  { name: 'index', title: 'Home', on: 'home', off: 'home-outline' },
  { name: 'calendar', title: 'Calendar', on: 'calendar', off: 'calendar-outline' },
  { name: 'tasks', title: 'Tasks', on: 'checkbox', off: 'checkbox-outline' },
  { name: 'notes', title: 'Notes', on: 'document-text', off: 'document-text-outline' },
  { name: 'ai', title: 'AI', on: 'sparkles', off: 'sparkles-outline' },
];

function TabScreen({ children, onFocus }: { children: ReactNode; onFocus: (target: Target) => void }) {
  const ref = useBlurTarget();
  useFocusEffect(useCallback(() => onFocus(ref), [onFocus, ref]));
  return <BlurTarget target={ref}>{children}</BlurTarget>;
}

export default function TabsLayout() {
  const accent = useAccent();
  const inset = useSafeAreaInsets();
  const path = usePathname();
  // The layer of whichever tab is showing, for the tab bar to blur on Android.
  const [content, setContent] = useState<Target>();
  const barHeight = 62 + inset.bottom;
  return (
    <View style={{ flex: 1 }}>
    <TabSpace.Provider value={barHeight}>
    <Tabs
      // Each screen is the layer the tab bar blurs on Android.
      screenLayout={({ children }) => <TabScreen onFocus={setContent}>{children}</TabScreen>}
      screenOptions={{
        tabBarBackground: () => <Frost target={content} />,
        headerShown: false,
        animation: 'fade',
        sceneStyle: { backgroundColor: colors.bg },
        tabBarActiveTintColor: accent.text,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { position: 'absolute', overflow: 'hidden', backgroundColor: 'transparent', elevation: 0, borderColor: colors.border, borderWidth: 1, borderTopWidth: 1, borderTopColor: colors.borderStrong, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, height: barHeight, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title, tabBarIcon: ({ focused, color }) => <Icon name={focused ? t.on : t.off} size={22} color={color as string} /> }} />
      ))}
    </Tabs>
    </TabSpace.Provider>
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

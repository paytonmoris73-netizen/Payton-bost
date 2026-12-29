import { Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DataProvider, useSync } from '@/state/data';
import { ReminderEngine } from '@/state/reminders';
import { colors, radius, space, type } from '@/theme/tokens';

export const unstable_settings = { anchor: '(tabs)' };

/** Visible on every screen while offline, so it's clear what hasn't reached the server. */
function SyncStatus() {
  const { offline, pending } = useSync();
  const top = useSafeAreaInsets().top;
  if (!offline) return null;
  return (
    <View style={[s.wrap, { top: top + 2 }]} pointerEvents="none" accessibilityLiveRegion="polite">
      <Text style={s.pill}>Offline · {pending ? `${pending} change${pending > 1 ? 's' : ''} waiting to sync` : 'showing saved data'}</Text>
    </View>
  );
}

export default function AppLayout() {
  const modal = { presentation: 'modal', animation: 'slide_from_bottom' } as const;
  return (
    <DataProvider>
      <ReminderEngine />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'slide_from_right' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="chat" />
        <Stack.Screen name="event" options={modal} />
        <Stack.Screen name="task" options={modal} />
        <Stack.Screen name="reminder" options={modal} />
        <Stack.Screen name="routine-editor" options={modal} />
        <Stack.Screen name="capture" options={{ presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }} />
      </Stack>
      <SyncStatus />
    </DataProvider>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  pill: { ...type.caption, color: colors.warning, backgroundColor: colors.glassStrong, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: 3, overflow: 'hidden' },
});

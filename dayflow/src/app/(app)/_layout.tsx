import { Stack } from 'expo-router';
import { DataProvider } from '@/state/data';
import { colors } from '@/theme/tokens';

export const unstable_settings = { anchor: '(tabs)' };

export default function AppLayout() {
  const modal = { presentation: 'modal', animation: 'slide_from_bottom' } as const;
  return (
    <DataProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'slide_from_right' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="event" options={modal} />
        <Stack.Screen name="task" options={modal} />
      </Stack>
    </DataProvider>
  );
}

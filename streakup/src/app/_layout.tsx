import { Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold, useFonts } from '@expo-google-fonts/manrope';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { CelebrationHost } from '@/components/Celebration';
import { DialogHost, ToastHost } from '@/components/Overlays';
import { backend } from '@/services';
import { useStore } from '@/store';
import { color } from '@/theme';

void SplashScreen.preventAutoHideAsync().catch(() => {});

export { ErrorBoundary } from '@/components/ErrorBoundary';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold });
  const hydrated = useStore((s) => s.hydrated);
  const ready = hydrated && (fontsLoaded || !!fontError);

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  useEffect(() => {
    if (!hydrated) return;
    const { auth } = backend(() => useStore.getState().circles);
    const unsubscribe = auth?.onChange((account) => useStore.getState().attachAccount(account));
    // Retry anything that failed while offline when the app comes back.
    const foreground = AppState.addEventListener('change', (s) => s === 'active' && void useStore.getState().sync());
    return () => {
      unsubscribe?.();
      foreground.remove();
    };
  }, [hydrated]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: color.bg }} />;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: color.bg }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg }, animation: 'slide_from_right' }} />
        <ToastHost />
        <CelebrationHost />
        <DialogHost />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

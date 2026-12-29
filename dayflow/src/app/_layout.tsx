import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Loading } from '@/components/ui';
import { BlurRoot, BlurTarget, useBlurTarget } from '@/components/ui/Frost';
import { ConfirmProvider } from '@/components/ui/Sheet';
import { ToastProvider } from '@/components/ui/Toast';
import { prefsOf } from '@/logic/prefs';
import { setHaptics } from '@/services/haptics';
import { SessionProvider, useSession } from '@/state/session';
import { colors } from '@/theme/tokens';

function Routes() {
  const { user, profile, loading } = useSession();
  setHaptics(prefsOf(profile).haptics);
  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.bg }}>
        <Loading />
      </View>
    );
  }
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'slide_from_right' }}>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Protected guard={!!user && !profile?.onboarded}>
        <Stack.Screen name="(onboarding)" options={{ animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Protected guard={!!user && !!profile?.onboarded}>
        <Stack.Screen name="(app)" options={{ animation: 'fade' }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const content = useBlurTarget();
  return (
    <SafeAreaProvider>
      <BlurRoot target={content}>
      <ToastProvider>
        <SessionProvider>
          <ConfirmProvider>
            <StatusBar style="light" />
            <BlurTarget>
              <Routes />
            </BlurTarget>
          </ConfirmProvider>
        </SessionProvider>
      </ToastProvider>
      </BlurRoot>
    </SafeAreaProvider>
  );
}

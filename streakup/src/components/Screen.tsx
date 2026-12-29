import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, useWindowDimensions, View, type RefreshControlProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { space, TAB_BAR_SPACE, WIDE } from '@/theme';
import { Background } from './Background';
import { IconButton } from './Button';
import { Text } from './Text';

export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/today'));

export const useWide = () => useWindowDimensions().width >= WIDE;

export function Header({ title, subtitle, back, right }: { title: string; subtitle?: string; back?: boolean; right?: ReactNode }) {
  return (
    <View style={styles.header}>
      {back ? <IconButton icon={ChevronLeft} label="Go back" onPress={goBack} /> : null}
      <View style={{ flex: 1 }}>
        <Text variant={back ? 'heading' : 'title'} numberOfLines={2}>{title}</Text>
        {subtitle ? <Text variant="caption">{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function Screen({
  children, tabbed, maxWidth = 640, refreshControl,
}: {
  children: ReactNode;
  tabbed?: boolean;
  maxWidth?: number;
  refreshControl?: React.ReactElement<RefreshControlProps>;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1 }}>
      <Background />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={refreshControl}
          contentContainerStyle={[
            styles.content,
            { maxWidth, paddingTop: insets.top + space.md, paddingBottom: insets.bottom + (tabbed ? TAB_BAR_SPACE : space.xl) },
          ]}
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <View style={{ gap: space.md }}>
      <View style={styles.sectionHead}>
        <Text variant="heading">{title}</Text>
        {action}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', alignSelf: 'center', paddingHorizontal: space.lg + 2, gap: space.xl },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 46 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
});

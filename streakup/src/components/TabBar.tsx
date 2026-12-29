import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { ChartNoAxesColumn, Compass, Sun, UserRound, Users } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color, font, radius } from '@/theme';
import { Touch } from './Button';
import { Glass } from './Glass';
import { Text } from './Text';

export const TABS = [
  { name: 'today', label: 'Today', icon: Sun },
  { name: 'explore', label: 'Explore', icon: Compass },
  { name: 'circles', label: 'Circles', icon: Users },
  { name: 'progress', label: 'Progress', icon: ChartNoAxesColumn },
  { name: 'profile', label: 'Profile', icon: UserRound },
] as const;

export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const item = width / TABS.length;
  const x = useSharedValue(0);
  useEffect(() => {
    x.value = withSpring(state.index * item, { damping: 22, stiffness: 240 });
  }, [state.index, item, x]);
  const indicator = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(insets.bottom, 10) }]}>
      <Glass blur padded={false} style={styles.bar}>
        <View style={styles.row} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} accessibilityRole="tablist">
          {width ? (
            <Animated.View style={[styles.indicator, { width: item }, indicator]}>
              <View style={styles.pill} />
            </Animated.View>
          ) : null}
          {TABS.map((tab) => {
            const index = state.routes.findIndex((r) => r.name === tab.name);
            const focused = state.index === index;
            const Icon = tab.icon;
            return (
              <Touch
                key={tab.name}
                accessibilityRole="tab"
                accessibilityLabel={tab.label}
                accessibilityState={{ selected: focused }}
                aria-selected={focused}
                style={styles.item}
                onPress={() => {
                  const event = emitter.emit({ type: 'tabPress', target: state.routes[index].key, canPreventDefault: true });
                  if (!focused && !event.defaultPrevented) navigateToTab(state.routes[index].key);
                }}
              >
                <Icon size={21} color={focused ? color.text : color.faint} strokeWidth={focused ? 2.4 : 1.9} />
                <Text variant="caption" maxFontSizeMultiplier={1.1} style={{ fontSize: 10.5, color: focused ? color.text : color.faint, fontFamily: focused ? font.bold : font.medium }}>
                  {tab.label}
                </Text>
              </Touch>
            );
          })}
        </View>
      </Glass>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, right: 12, alignItems: 'center' },
  bar: { width: '100%', maxWidth: 520, borderRadius: radius.xl, borderColor: color.lineStrong, backgroundColor: 'rgba(24,25,36,0.62)', padding: 6 },
  row: { flexDirection: 'row' },
  item: { flex: 1, height: 52, alignItems: 'center', justifyContent: 'center', gap: 3 },
  indicator: { position: 'absolute', top: 0, bottom: 0, left: 0, paddingHorizontal: 4 },
  pill: { flex: 1, borderRadius: 16, backgroundColor: 'rgba(155,133,255,0.2)', borderWidth: 1, borderColor: 'rgba(155,133,255,0.35)' },
});

import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { createContext, useContext, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator, Animated, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View,
  type PressableProps, type StyleProp, type TextInputProps, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAccent } from '@/state/session';
import { Backdrop } from './Backdrop';
import { colors, layout, motion, radius, shadow, space, type } from '@/theme/tokens';

export type IconName = ComponentProps<typeof Ionicons>['name'];
export const Icon = ({ name, size = 20, color = colors.textSoft }: { name: IconName; size?: number; color?: string }) => (
  <Ionicons name={name} size={size} color={color} />
);

const useNativeDriver = Platform.OS !== 'web';

export function Touch({ style, children, onPress, disabled, ...rest }: Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v: number) => Animated.timing(scale, { toValue: v, duration: motion.fast, useNativeDriver }).start();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled} onPressIn={() => to(motion.pressScale)} onPressOut={() => to(1)} {...rest}>
      <Animated.View style={[style, { transform: [{ scale }] }, disabled && { opacity: 0.45 }]}>{children}</Animated.View>
    </Pressable>
  );
}

/** Height of the frosted tab bar that tab screens scroll underneath; 0 elsewhere. */
export const TabSpace = createContext(0);
export const useTabSpace = () => useContext(TabSpace);

/** Page shell: background light, safe areas, centred column, optional scrolling. */
export function Screen({ children, scroll = true, edges = 'top', footer, style }: {
  children: ReactNode; scroll?: boolean; edges?: 'top' | 'all' | 'none'; footer?: ReactNode; style?: StyleProp<ViewStyle>;
}) {
  const inset = useSafeAreaInsets();
  const tabs = useTabSpace();
  const pad = {
    paddingTop: edges === 'none' ? 0 : inset.top + space.sm,
    paddingBottom: edges === 'all' ? inset.bottom + space.lg : 0,
  };
  return (
    <View style={s.root}>
      <Backdrop />
      <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView style={s.flex} contentContainerStyle={[s.column, pad, { paddingBottom: (pad.paddingBottom || 0) + space.xxl }, style, tabs > 0 && { paddingBottom: ((StyleSheet.flatten(style)?.paddingBottom as number | undefined) ?? space.xxl) + tabs }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        ) : (
          <View style={[s.flex, s.column, pad, style]}>{children}</View>
        )}
        {footer}
      </KeyboardAvoidingView>
    </View>
  );
}

export function Header({ title, icon, back, right }: { title: string; icon?: IconName; back?: boolean; right?: ReactNode }) {
  const accent = useAccent();
  return (
    <View style={s.header}>
      {back && <IconButton icon="chevron-back" label="Go back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}
      {icon && <Icon name={icon} size={22} color={accent.text} />}
      <Text style={s.title} numberOfLines={1} accessibilityRole="header">{title}</Text>
      {right}
    </View>
  );
}

export const IconButton = ({ icon, label, onPress, color, badge }: { icon: IconName; label: string; onPress: () => void; color?: string; badge?: boolean }) => (
  <Touch accessibilityLabel={label} onPress={onPress} style={s.iconButton} hitSlop={6}>
    <Icon name={icon} size={22} color={color ?? colors.text} />
    {badge && <View style={s.badge} />}
  </Touch>
);

export const Card = ({ children, style, onPress, label }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; label?: string }) =>
  onPress ? (
    <Touch onPress={onPress} style={[s.card, style]} accessibilityLabel={label}>{children}</Touch>
  ) : (
    <View style={[s.card, style]}>{children}</View>
  );

export function Button({ title, onPress, variant = 'primary', icon, busy, disabled }: {
  title: string; onPress: () => void; variant?: 'primary' | 'glass' | 'text' | 'danger'; icon?: IconName; busy?: boolean; disabled?: boolean;
}) {
  const accent = useAccent();
  const color = variant === 'danger' ? colors.danger : variant === 'text' ? accent.text : colors.text;
  return (
    <Touch
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityLabel={title}
      style={[s.button, variant === 'primary' && [{ backgroundColor: accent.solid }, shadow.accent(accent.solid)], (variant === 'glass' || variant === 'danger') && s.glassButton]}
    >
      {busy ? <ActivityIndicator color={colors.text} /> : (
        <View style={s.row}>
          {icon && <Icon name={icon} size={18} color={color} />}
          <Text style={[type.heading, { color }]}>{title}</Text>
        </View>
      )}
    </Touch>
  );
}

export function Field({ label, icon, right, style, ...rest }: TextInputProps & { label: string; icon?: IconName; right?: ReactNode }) {
  const accent = useAccent();
  const [focused, setFocused] = useState(false);
  return (
    <View style={[s.field, focused && { borderColor: accent.solid }, rest.multiline && { alignItems: 'flex-start', paddingVertical: space.md }]}>
      {icon && <Icon name={icon} size={18} color={colors.textMuted} />}
      <TextInput accessibilityLabel={label} placeholder={label} placeholderTextColor={colors.textMuted} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} style={[s.input, rest.multiline && { minHeight: 80, textAlignVertical: 'top' }, style]} {...rest} />
      {right}
    </View>
  );
}

export function Chip({ label, active, onPress, color }: { label: string; active?: boolean; onPress: () => void; color?: string }) {
  const accent = useAccent();
  return (
    <Touch onPress={onPress} accessibilityLabel={label} accessibilityState={{ selected: active }} style={[s.chip, active && { backgroundColor: color ?? accent.solid, borderColor: color ?? accent.solid }]}>
      <Text style={[type.label, { color: active ? colors.text : colors.textSoft }]}>{label}</Text>
    </Touch>
  );
}

export const ChipRow = ({ children }: { children: ReactNode }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: space.sm }} keyboardShouldPersistTaps="handled">
    {children}
  </ScrollView>
);

export const Section = ({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) => {
  const accent = useAccent();
  return (
    <View style={s.section}>
      <Text style={[type.heading, { color: colors.text }]}>{title}</Text>
      {action && onAction && (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={10}>
          <Text style={[type.label, { color: accent.text }]}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
};

export const Empty = ({ icon, title, hint }: { icon: IconName; title: string; hint?: string }) => (
  <View style={s.empty}>
    <Icon name={icon} size={28} color={colors.textMuted} />
    <Text style={[type.heading, { color: colors.textSoft, textAlign: 'center' }]}>{title}</Text>
    {hint && <Text style={[type.caption, { color: colors.textMuted, textAlign: 'center' }]}>{hint}</Text>}
  </View>
);

export const Loading = () => {
  const accent = useAccent();
  return <ActivityIndicator style={{ padding: space.xl }} color={accent.text} />;
};

export function Row({ icon, title, subtitle, right, onPress, label }: {
  icon?: IconName; title: ReactNode; subtitle?: ReactNode; right?: ReactNode; onPress?: () => void; label?: string;
}) {
  const body = (
    <>
      {icon && <Icon name={icon} color={colors.textMuted} />}
      <View style={s.flex}>
        <Text style={[type.heading, { color: colors.text }]} numberOfLines={2}>{title}</Text>
        {!!subtitle && <Text style={[type.caption, { color: colors.textMuted }]} numberOfLines={2}>{subtitle}</Text>}
      </View>
    </>
  );
  // The pressable area and any trailing control are siblings, so buttons are never nested.
  return (
    <View style={s.listRow}>
      {onPress ? (
        <Pressable accessibilityRole="button" accessibilityLabel={label ?? (typeof title === 'string' ? title : undefined)} onPress={onPress} style={({ pressed }) => [s.rowPress, pressed && { opacity: 0.6 }]}>
          {body}
          {!right && <Icon name="chevron-forward" size={16} color={colors.textMuted} />}
        </Pressable>
      ) : (
        <View style={s.rowPress}>{body}</View>
      )}
      {right}
    </View>
  );
}

export function Progress({ ratio, label }: { ratio: number; label: string }) {
  const accent = useAccent();
  return (
    <View style={s.track} accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: Math.round(ratio * 100) }}>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: accent.solid, width: `${Math.round(ratio * 100)}%` }} />
    </View>
  );
}

export function Toggle({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  const accent = useAccent();
  return <Row title={label} subtitle={hint} right={<Switch accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ true: accent.solid }} />} />;
}

export const Wrap = ({ children }: { children: ReactNode }) => <View style={s.wrap}>{children}</View>;

export const text = StyleSheet.create({
  body: { ...type.body, color: colors.textSoft },
  heading: { ...type.heading, color: colors.text },
  caption: { ...type.caption, color: colors.textMuted },
  label: { ...type.label, color: colors.textSoft },
});

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  column: { width: '100%', maxWidth: layout.maxWidth, alignSelf: 'center', paddingHorizontal: space.lg, gap: space.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: layout.touch },
  title: { ...type.title, color: colors.text, flex: 1 },
  iconButton: { width: layout.touch, height: layout.touch, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 10, right: 11, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.danger },
  card: { backgroundColor: colors.glass, borderColor: colors.border, borderWidth: 1, borderTopColor: colors.borderStrong, borderRadius: radius.lg, padding: space.lg, gap: space.sm, ...shadow.card },
  button: { minHeight: 50, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xl },
  glassButton: { backgroundColor: colors.glassStrong, borderWidth: 1, borderColor: colors.borderStrong },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  field: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: space.lg, minHeight: 52 },
  input: { ...type.body, outlineStyle: 'solid', outlineWidth: 0, lineHeight: undefined, color: colors.text, flex: 1, minWidth: 0, paddingVertical: space.sm },
  chip: { minHeight: 36, justifyContent: 'center', paddingHorizontal: space.lg, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.glass },
  section: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: space.sm },
  empty: { alignItems: 'center', gap: space.sm, paddingVertical: space.xl, paddingHorizontal: space.lg },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, marginVertical: 3, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border, borderTopColor: colors.borderStrong, borderRadius: radius.md },
  rowPress: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingVertical: space.sm },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.glassStrong, overflow: 'hidden' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});

import { Check, type AppIcon } from '@/components/icons';
import { StyleSheet, Switch, TextInput, View, type TextInputProps } from 'react-native';
import { color, font, radius, space } from '@/theme';
import { Touch } from './Button';
import { Glass } from './Glass';
import { Text } from './Text';

export function Chip({ label, selected, onPress, icon: Icon }: { label: string; selected?: boolean; onPress: () => void; icon?: AppIcon }) {
  return (
    <Touch
      onPress={onPress}
      accessibilityState={{ selected: !!selected }}
      aria-selected={!!selected}
      style={[styles.chip, selected && styles.chipOn]}
    >
      {Icon ? <Icon size={16} color={selected ? color.text : color.dim} weight={selected ? 'fill' : 'regular'} /> : null}
      <Text variant="label" tone={selected ? 'text' : 'dim'}>{label}</Text>
      {selected && !Icon ? <Check size={14} color={color.text} weight="bold" /> : null}
    </Touch>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={styles.segment} accessibilityRole="tablist">
      {options.map((o) => (
        <Touch
          key={o.id}
          accessibilityRole="tab"
          accessibilityState={{ selected: o.id === value }}
          aria-selected={o.id === value}
          onPress={() => onChange(o.id)}
          style={[styles.segmentItem, o.id === value && styles.segmentOn]}
        >
          <Text variant="label" tone={o.id === value ? 'text' : 'faint'}>{o.label}</Text>
        </Touch>
      ))}
    </View>
  );
}

export function Field({ label, error, hint, style, ...props }: TextInputProps & { label: string; error?: string; hint?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text variant="label" tone="dim">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={color.faint}
        selectionColor={color.violet}
        {...props}
        style={[styles.input, props.multiline && { minHeight: 96, textAlignVertical: 'top' }, !!error && { borderColor: color.danger }, style]}
      />
      {error ? <Text variant="caption" tone="danger" accessibilityLiveRegion="polite">{error}</Text> : hint ? <Text variant="caption" tone="faint">{hint}</Text> : null}
    </View>
  );
}

export function Row({ icon: Icon, title, detail, onPress, right, last }: { icon?: AppIcon; title: string; detail?: string; onPress?: () => void; right?: React.ReactNode; last?: boolean }) {
  const body = (
    <View style={[styles.row, !last && styles.rowLine]}>
      {Icon ? <Icon size={20} color={color.dim} /> : null}
      <View style={{ flex: 1 }}>
        <Text variant="label" style={{ fontSize: 15 }}>{title}</Text>
        {detail ? <Text variant="caption">{detail}</Text> : null}
      </View>
      {right}
    </View>
  );
  return onPress ? <Touch onPress={onPress}>{body}</Touch> : body;
}

export function Toggle({ title, detail, value, onChange, disabled, last }: { title: string; detail?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean; last?: boolean }) {
  return (
    <Row
      title={title}
      detail={detail}
      last={last}
      right={
        <Switch
          accessibilityLabel={title}
          value={value}
          onValueChange={onChange}
          disabled={disabled}
          trackColor={{ true: color.violetDeep, false: '#353848' }}
          thumbColor="#F4F4FA"
          {...{ activeThumbColor: '#F4F4FA' }}
        />
      }
    />
  );
}

export function EmptyState({ icon: Icon, title, message, action }: { icon: AppIcon; title: string; message: string; action?: React.ReactNode }) {
  return (
    <Glass style={styles.empty}>
      <View style={styles.emptyIcon}><Icon size={22} color={color.text} /></View>
      <Text variant="heading" style={{ textAlign: 'center' }}>{title}</Text>
      <Text style={{ textAlign: 'center', maxWidth: 340 }}>{message}</Text>
      {action}
    </Glass>
  );
}

export function Notice({ children, icon: Icon }: { children: string; icon: AppIcon }) {
  return (
    <View style={styles.notice}>
      <Icon size={16} color={color.dim} />
      <Text variant="caption" style={{ flex: 1 }}>{children}</Text>
    </View>
  );
}

export function ProgressBar({ value, tint = color.violet }: { value: number; tint?: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: pct }}>
      <View style={{ width: `${pct}%`, height: '100%', borderRadius: 4, backgroundColor: tint }} />
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 13, minHeight: 38, borderRadius: radius.md, borderWidth: 1, borderColor: color.line, backgroundColor: color.glass },
  chipOn: { borderColor: 'rgba(255,255,255,0.42)', backgroundColor: 'rgba(255,255,255,0.12)' },
  segment: { flexDirection: 'row', padding: 4, gap: 4, borderRadius: radius.md + 2, backgroundColor: 'rgba(0,0,0,0.28)', borderWidth: 1, borderColor: color.line },
  segmentItem: { flex: 1, minHeight: 36, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm + 1 },
  segmentOn: { backgroundColor: 'rgba(255,255,255,0.12)', boxShadow: '0px 2px 8px rgba(0,0,0,0.3)' },
  input: { color: color.text, fontFamily: font.medium, fontSize: 15, minHeight: 48, paddingHorizontal: 14, paddingVertical: 12, borderRadius: radius.md, borderWidth: 1, borderColor: color.line, backgroundColor: 'rgba(0,0,0,0.25)' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 13, minHeight: 52 },
  rowLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.line },
  empty: { alignItems: 'center', gap: space.sm, paddingVertical: space.xl },
  emptyIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: color.glassStrong, borderWidth: 1, borderColor: color.line },
  notice: { flexDirection: 'row', gap: space.sm, padding: space.md, borderRadius: radius.md, backgroundColor: color.glass, borderWidth: 1, borderColor: color.line },
  track: { height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.09)', overflow: 'hidden' },
});

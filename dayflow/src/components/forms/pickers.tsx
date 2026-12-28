import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatLong, formatTime, nowTime, toKey } from '@/logic/dates';
import { colors, radius, space, type } from '@/theme/tokens';
import type { DateKey, TimeKey } from '@/types';
import { Button, Chip, Icon, Touch, type IconName, text } from '../ui';
import { Sheet } from '../ui/Sheet';
import { MonthView } from './MonthView';

function Row({ icon, label, value, onPress }: { icon: IconName; label: string; value: string; onPress: () => void }) {
  return (
    <Touch onPress={onPress} style={s.row} accessibilityLabel={`${label}: ${value}`}>
      <Icon name={icon} size={18} color={colors.textMuted} />
      <Text style={[text.label, { flex: 1 }]}>{label}</Text>
      <Text style={[type.body, { color: colors.text }]}>{value}</Text>
    </Touch>
  );
}

export function DateField({ label, value, onChange, clearable }: { label: string; value: DateKey | null; onChange: (v: DateKey | null) => void; clearable?: boolean }) {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(value ?? toKey(new Date()));
  return (
    <>
      <Row icon="calendar-outline" label={label} value={value ? formatLong(value) + `, ${value.slice(0, 4)}` : 'None'} onPress={() => { setShown(value ?? toKey(new Date())); setOpen(true); }} />
      <Sheet visible={open} title={label} onClose={() => setOpen(false)}>
        <MonthView month={shown} selected={value ?? ''} onMonth={setShown} onSelect={(d) => { onChange(d); setOpen(false); }} />
        {clearable && <Button title="No date" variant="text" onPress={() => { onChange(null); setOpen(false); }} />}
      </Sheet>
    </>
  );
}

const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

export function TimeField({ label, value, onChange }: { label: string; value: TimeKey; onChange: (v: TimeKey) => void }) {
  const [open, setOpen] = useState(false);
  const [h, m] = (value || nowTime()).split(':').map(Number);
  const set = (hour: number, minute: number) => onChange(`${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`);
  const pm = h >= 12;
  return (
    <>
      <Row icon="time-outline" label={label} value={formatTime(value)} onPress={() => setOpen(true)} />
      <Sheet visible={open} title={`${label}: ${formatTime(value)}`} onClose={() => setOpen(false)}>
        <Text style={text.caption}>Hour</Text>
        <View style={s.wrap}>{HOURS.map((x) => <Chip key={x} label={String(x)} active={(h % 12 || 12) === x} onPress={() => set((x % 12) + (pm ? 12 : 0), m)} />)}</View>
        <Text style={text.caption}>Minute</Text>
        <View style={s.wrap}>{MINUTES.map((x) => <Chip key={x} label={`:${String(x).padStart(2, '0')}`} active={m === x} onPress={() => set(h, x)} />)}</View>
        <View style={s.wrap}>
          <Chip label="AM" active={!pm} onPress={() => set(h % 12, m)} />
          <Chip label="PM" active={pm} onPress={() => set((h % 12) + 12, m)} />
        </View>
        <Button title="Done" onPress={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 52, paddingHorizontal: space.lg, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.glass },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});

import { memo, useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { formatRelative, formatTime } from '@/logic/dates';
import { isOverdue } from '@/logic/tasks';
import { useActions } from '@/state/data';
import { useAccent, usePrefs } from '@/state/session';
import { colors, motion, radius, space, type } from '@/theme/tokens';
import type { CalendarEvent, DateKey, Task } from '@/types';
import { Icon, Touch, text } from './ui';
import { useConfirm } from './ui/Sheet';
import { SwipeRow } from './ui/SwipeRow';

export const TaskRow = memo(function TaskRow({ task, today, onToggle, onOpen }: { task: Task; today: DateKey; onToggle: (t: Task) => void; onOpen: (t: Task) => void }) {
  const accent = useAccent();
  const pop = useRef(new Animated.Value(1)).current;
  const wasDone = useRef(task.done);
  useEffect(() => {
    if (task.done && !wasDone.current) {
      const useNativeDriver = Platform.OS !== 'web';
      Animated.sequence([
        Animated.timing(pop, { toValue: 1.35, duration: motion.fast, useNativeDriver }),
        Animated.spring(pop, { toValue: 1, friction: 4, useNativeDriver }),
      ]).start();
    }
    wasDone.current = task.done;
  }, [task.done, pop]);
  const overdue = isOverdue(task, today);
  const level = usePrefs().prefs.priorities.find((p) => p.id === task.priority);
  const steps = task.subtasks ?? [];
  const { remove } = useActions();
  const confirm = useConfirm();
  return (
    <SwipeRow
      gap={3}
      right={{ label: task.done ? 'Reopen' : 'Done', icon: task.done ? 'arrow-undo' : 'checkmark', color: colors.success, run: () => onToggle(task) }}
      left={{ label: 'Delete', icon: 'trash-outline', color: colors.danger, run: () => confirm({ title: 'Delete this task?', message: task.title, choices: [{ label: 'Delete', danger: true, run: () => remove('tasks', task.id) }] }) }}
    >
      <View style={s.task}>
        <Touch onPress={() => onToggle(task)} style={s.check} accessibilityRole="checkbox" accessibilityState={{ checked: task.done }} accessibilityLabel={`${task.done ? 'Reopen' : 'Complete'} ${task.title}`}>
          <Animated.View style={[s.circle, task.done && { backgroundColor: accent.solid, borderColor: accent.solid }, { transform: [{ scale: pop }] }]}>
            {task.done && <Icon name="checkmark" size={15} color={colors.text} />}
          </Animated.View>
        </Touch>
        <View style={{ flex: 1 }}>
          <Touch onPress={() => onOpen(task)} accessibilityLabel={`Edit ${task.title}`} style={s.body}>
            <Text style={[type.heading, { color: task.done ? colors.textMuted : colors.text, textDecorationLine: task.done ? 'line-through' : 'none' }]} numberOfLines={2}>{task.title}</Text>
            <Text style={text.caption}>
              {overdue && <Text style={{ color: colors.danger }}>Overdue · </Text>}
              {task.due ? formatRelative(task.due, today) : 'No due date'}
              {level && <Text style={{ color: level.color }}> · {level.name}</Text>}
              {task.category ? ` · ${task.category}` : ''}
              {steps.length ? ` · ${steps.filter((x) => x.done).length}/${steps.length} steps` : ''}
              {task.repeat && task.repeat !== 'none' ? ` · ${task.repeat}` : ''}
            </Text>
          </Touch>
        </View>
      </View>
    </SwipeRow>
  );
});

export const EventRow = memo(function EventRow({ event, onPress, when }: { event: CalendarEvent; onPress: () => void; when?: string }) {
  return (
    <Touch onPress={onPress} style={s.event} accessibilityLabel={`Edit ${event.title}`}>
      <View style={[s.bar, { backgroundColor: event.color }]} />
      <View style={{ flex: 1 }}>
        <Text style={text.heading} numberOfLines={1}>{event.title}</Text>
        <Text style={text.caption}>{when ? `${when} · ` : ''}{formatTime(event.start)} – {formatTime(event.end)}{event.repeat !== 'none' ? ` · ${event.repeat}` : ''}</Text>
        {!!event.description && <Text style={text.caption} numberOfLines={1}>{event.description}</Text>}
      </View>
      <Icon name="chevron-forward" size={16} color={colors.textMuted} />
    </Touch>
  );
});

const s = StyleSheet.create({
  task: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.xs, marginVertical: 3, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border, borderTopColor: colors.borderStrong, borderRadius: radius.md },
  check: { width: 44, height: 56, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  body: { paddingVertical: space.md, gap: 2 },
  event: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.md, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border },
  bar: { width: 4, alignSelf: 'stretch', borderRadius: 2 },
});

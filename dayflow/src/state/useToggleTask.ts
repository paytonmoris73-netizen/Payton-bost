import { useCallback, useRef } from 'react';
import { toKey } from '@/logic/dates';
import { toggleTask } from '@/logic/tasks';
import { success, tick } from '@/services/haptics';
import type { Task } from '@/types';
import { useActions, useData } from './data';

export function useToggleTask() {
  const { save, remove } = useActions();
  const tasks = useRef<Task[]>([]);
  tasks.current = useData('tasks').items; // a ref keeps the callback stable for memoised rows
  return useCallback(
    (task: Task) => {
      if (task.done) tick();
      else success();
      const change = toggleTask(task, tasks.current, Date.now(), toKey(new Date()));
      change.save.forEach((t) => save('tasks', t));
      change.remove.forEach((id) => remove('tasks', id));
    },
    [save, remove],
  );
}

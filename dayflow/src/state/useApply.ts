import { useCallback } from 'react';
import { Refused, writesFor } from '@/assistant/apply';
import type { Action, Context } from '@/assistant/types';
import { useToast } from '@/components/ui/Toast';
import { useActions } from './data';

/** Runs an approved action through the normal save path. Returns false if it was refused. */
export function useApply(context: Context) {
  const { save, remove, saveList, removeList } = useActions();
  const toast = useToast();
  return useCallback(
    (action: Action): boolean => {
      try {
        for (const w of writesFor(action, context)) {
          if (w.op === 'save') save(w.name, w.item as never);
          else if (w.op === 'remove') remove(w.name, w.id);
          else if (w.op === 'saveList') saveList(w.list);
          else removeList(w.id);
        }
        return true;
      } catch (e) {
        if (!(e instanceof Refused)) throw e;
        toast(e.message);
        return false;
      }
    },
    [context, save, remove, saveList, removeList, toast],
  );
}

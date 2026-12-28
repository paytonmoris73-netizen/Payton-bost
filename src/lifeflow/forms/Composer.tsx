import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { CalendarEvent, Task } from "../data/types";
import { EventForm } from "./EventForm";
import { TaskForm } from "./TaskForm";

type Open =
  | { kind: "task"; task?: Task; date?: string }
  | { kind: "event"; event?: CalendarEvent; date: string }
  | null;

interface Api {
  newTask(date?: string): void;
  editTask(task: Task): void;
  newEvent(date: string): void;
  editEvent(event: CalendarEvent): void;
}

const Ctx = createContext<Api | null>(null);

/** Hosts the create/edit dialogs so any screen can open them. */
export function ComposerProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<Open>(null);
  const close = useCallback(() => setOpen(null), []);
  const api = useMemo<Api>(
    () => ({
      newTask: (date) => setOpen({ kind: "task", date }),
      editTask: (task) => setOpen({ kind: "task", task }),
      newEvent: (date) => setOpen({ kind: "event", date }),
      editEvent: (event) => setOpen({ kind: "event", event, date: event.date }),
    }),
    [],
  );
  return (
    <Ctx.Provider value={api}>
      {children}
      {open?.kind === "task" && <TaskForm key={open.task?.id ?? "new"} task={open.task} defaultDate={open.date} onClose={close} />}
      {open?.kind === "event" && <EventForm key={open.event?.id ?? "new"} event={open.event} defaultDate={open.date} onClose={close} />}
    </Ctx.Provider>
  );
}

export function useComposer(): Api {
  const v = useContext(Ctx);
  if (!v) throw new Error("useComposer must be used inside ComposerProvider");
  return v;
}

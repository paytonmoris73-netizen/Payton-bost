import { create } from "zustand";

/**
 * Small, non-persisted UI state that should survive switching tabs
 * (tabs unmount to keep memory low, so their local state would otherwise reset).
 */
interface UiState {
  trainFilter: string;
  progressRange: string;
  coachDraft: string;
  set: (p: Partial<Omit<UiState, "set">>) => void;
}
export const useUi = create<UiState>((set) => ({
  trainFilter: "For You",
  progressRange: "3M",
  coachDraft: "",
  set: (p) => set(p),
}));

/* ---------- toasts ---------- */

export interface Toast {
  id: number;
  text: string;
  tone: "info" | "error" | "success";
  action?: { label: string; run: () => void };
}
interface ToastState {
  toasts: Toast[];
  push: (t: Omit<Toast, "id">, ms?: number) => void;
  dismiss: (id: number) => void;
}
let nextId = 1;
const timers = new Map<number, number>();
export const useToasts = create<ToastState>((set, get) => ({
  toasts: [],
  push: (t, ms = 4500) => {
    const id = nextId++;
    // Same message already showing: don't stack duplicates.
    if (get().toasts.some((x) => x.text === t.text)) return;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { ...t, id }] }));
    timers.set(id, window.setTimeout(() => get().dismiss(id), ms));
  },
  dismiss: (id) => {
    clearTimeout(timers.get(id));
    timers.delete(id);
    set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) }));
  },
}));
export const notify = (text: string, tone: Toast["tone"] = "info", action?: Toast["action"]) => useToasts.getState().push({ text, tone, action });

/* ---------- in-app confirm (replaces blocking window.confirm) ---------- */

export interface ConfirmReq {
  title: string;
  message?: string;
  confirm?: string;
  cancel?: string;
  danger?: boolean;
  resolve: (ok: boolean) => void;
}
export const useConfirm = create<{ req: ConfirmReq | null }>(() => ({ req: null }));

export function confirmAsk(o: Omit<ConfirmReq, "resolve">): Promise<boolean> {
  return new Promise((resolve) => {
    // A second request while one is open resolves the first as "no".
    useConfirm.getState().req?.resolve(false);
    useConfirm.setState({ req: { ...o, resolve } });
  });
}

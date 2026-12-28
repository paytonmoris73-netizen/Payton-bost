import type { AssistantMode } from "../data/types";

/** One-shot message passed from another screen to the assistant composer (e.g. "Ask AI about this homework"). */
let pending: { text: string; mode?: AssistantMode } | null = null;
export const setAssistantPrefill = (text: string, mode?: AssistantMode) => { pending = { text, mode }; };
export const takeAssistantPrefill = () => { const p = pending; pending = null; return p; };

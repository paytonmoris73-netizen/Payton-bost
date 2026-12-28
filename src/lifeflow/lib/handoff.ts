/** One-shot message passed from another screen to the assistant composer (e.g. "Ask AI about this homework"). */
let pending: string | null = null;
export const setAssistantPrefill = (text: string) => { pending = text; };
export const takeAssistantPrefill = () => { const p = pending; pending = null; return p; };

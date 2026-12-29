/**
 * Optional external provider. It is off unless the developer sets EXPO_PUBLIC_ASSISTANT_URL to a
 * server they run AND the user switches it on. That server holds any API key; the app never does.
 *
 * Request:  POST {message}  with the user's Firebase ID token as a bearer token.
 * Response: {"text": string, "checklist"?: {"title": string, "items": string[]}}
 * Only the typed message is sent, never tasks, notes or calendar data. Replies are treated as
 * untrusted text: they can't create, change or delete anything.
 */
import type { Reply } from './types';

export const DAILY_LIMIT = 30;
const TIMEOUT_MS = 20_000;

export interface RemoteConfig {
  url: string;
  token: () => Promise<string>;
  usedToday: () => Promise<number>;
  countUse: () => Promise<void>;
  fetch?: typeof fetch;
}

export async function askRemote(message: string, config: RemoteConfig): Promise<Reply> {
  if ((await config.usedToday()) >= DAILY_LIMIT) return { text: `You’ve reached today’s limit of ${DAILY_LIMIT} external requests. On-device commands still work.`, blocks: [] };
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), TIMEOUT_MS);
  try {
    await config.countUse();
    const res = await (config.fetch ?? fetch)(config.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await config.token()}` },
      body: JSON.stringify({ message: message.slice(0, 2000) }),
      signal: stop.signal,
    });
    if (!res.ok) throw new Error(String(res.status));
    const json = (await res.json()) as { text?: unknown; checklist?: { title?: unknown; items?: unknown } };
    if (typeof json.text !== 'string') throw new Error('bad response');
    const items = Array.isArray(json.checklist?.items) ? json.checklist.items.filter((x): x is string => typeof x === 'string').slice(0, 50) : [];
    return {
      text: `${json.text.slice(0, 4000)}\n\n— Written by your external AI provider. Check it before relying on it.`,
      blocks: items.length ? [{ type: 'checklist', id: `remote-${Date.now()}`, title: String(json.checklist?.title ?? 'Checklist').slice(0, 100), items: items.map((t, i) => ({ id: String(i), title: t.slice(0, 200), done: false })) }] : [],
    };
  } catch {
    return { text: 'The external provider didn’t answer. On-device commands still work.', blocks: [] };
  } finally {
    clearTimeout(timer);
  }
}

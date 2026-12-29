/**
 * Durable write queue. Every change is recorded on the device before it is sent, so offline
 * work survives restarts. Entries are sent one at a time, oldest first (a list must exist
 * before anything refers to it), and merged with the server copy rather than overwriting it.
 */
import type { Doc } from '../logic/merge';

export interface KV {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export interface Entry {
  path: string; // full path, e.g. "users/u/tasks/abc" or "lists/xyz"
  data: Doc | null; // null = delete
  base: Doc | null; // version the change was made from; null = new document
  seq: number;
}

export interface Sent {
  data: Doc | null; // what the server holds now
  conflicts: string[];
}

export interface Handlers {
  send: (entry: Entry) => Promise<Sent>;
  committed: (entry: Entry, result: Sent) => void;
  rejected: (entry: Entry, error: unknown) => void;
}

const PERMANENT = ['permission-denied', 'invalid-argument', 'unauthenticated', 'resource-exhausted', 'not-found', 'already-exists'];
export const isPermanent = (e: unknown) => PERMANENT.includes((e as { code?: string })?.code ?? '');

export class Outbox {
  private entries = new Map<string, Entry>();
  private listeners = new Set<() => void>();
  /** Paths the server refused since the app started. */
  readonly failed = new Set<string>();
  private seq = Date.now();
  private saving: Promise<void> = Promise.resolve();
  private loaded: Promise<void>;
  private busy = false;
  private stopped = false;
  private retry: ReturnType<typeof setTimeout> | undefined;

  constructor(private storage: KV, private key: string, private handlers: Handlers, private upgradePath = (p: string) => p, private retryMs = 5000) {
    this.loaded = this.load();
  }

  private async load() {
    const raw = await this.storage.getItem(this.key).catch(() => null);
    if (!raw) return;
    for (const old of JSON.parse(raw) as Entry[]) {
      const entry = { ...old, path: this.upgradePath(old.path), base: old.base ?? null };
      if (!this.entries.has(entry.path)) this.entries.set(entry.path, entry);
    }
    this.emit();
  }

  write(path: string, data: Doc | null, base: Doc | null): Promise<void> {
    const queued = this.entries.get(path);
    this.failed.delete(path);
    // Keep the original starting point while edits stack up offline.
    this.entries.set(path, { path, data, base: queued ? queued.base : base, seq: ++this.seq });
    this.emit();
    const saved = this.persist();
    void this.flush();
    return saved;
  }

  async flush(): Promise<void> {
    if (this.busy || this.stopped) return;
    this.busy = true;
    clearTimeout(this.retry);
    await this.loaded;
    try {
      while (!this.stopped) {
        const entry = [...this.entries.values()].sort((a, b) => a.seq - b.seq)[0];
        if (!entry) break;
        let result: Sent | null = null;
        try {
          result = await this.handlers.send(entry);
        } catch (error) {
          if (!isPermanent(error)) {
            this.retry = setTimeout(() => void this.flush(), this.retryMs);
            break;
          }
          this.failed.add(entry.path);
          this.handlers.rejected(entry, error);
        }
        const current = this.entries.get(entry.path);
        if (current && current.seq !== entry.seq) {
          // Edited again while sending: the next change builds on what I just saved.
          if (result) current.base = entry.data;
        } else {
          this.entries.delete(entry.path);
        }
        if (result) this.handlers.committed(entry, result);
        this.emit();
        await this.persist();
      }
    } finally {
      this.busy = false;
    }
  }

  stop() {
    this.stopped = true;
    clearTimeout(this.retry);
  }

  start() {
    this.stopped = false;
    void this.flush();
  }

  /** Forgets unsent changes under a path, e.g. after deleting everything there. */
  drop(prefix: string) {
    for (const path of this.entries.keys()) if (path.startsWith(prefix)) this.entries.delete(path);
    this.emit();
    void this.persist();
  }

  pending = () => [...this.entries.values()];

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  }

  private persist() {
    this.saving = this.saving
      .then(() => this.loaded)
      .then(() => (this.entries.size ? this.storage.setItem(this.key, JSON.stringify(this.pending())) : this.storage.removeItem(this.key)))
      .catch(() => {});
    return this.saving;
  }

  private emit() {
    this.listeners.forEach((l) => l());
  }
}

/** Server copy + unsent changes = what the user should see. */
export function overlay<T extends { id: string }>(base: T[], pending: Entry[], prefix: string): T[] {
  const mine = pending.filter((e) => e.path.startsWith(prefix));
  if (!mine.length) return base;
  const byId = new Map(base.map((item) => [item.id, item]));
  for (const e of mine) {
    const id = e.path.slice(prefix.length);
    if (e.data) byId.set(id, { ...(e.data as unknown as T), id });
    else byId.delete(id);
  }
  return [...byId.values()];
}

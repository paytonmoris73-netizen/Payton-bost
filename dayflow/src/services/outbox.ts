/**
 * Durable write queue. The Firebase JS SDK only keeps unsent writes in memory on React Native,
 * so every write is recorded here first and dropped once the server acknowledges it.
 * Writes are whole-document, so replaying one is harmless.
 */
export interface KV {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export interface Entry {
  path: string; // e.g. "tasks/abc"
  data: object | null; // null = delete
  seq: number;
}

export class Outbox {
  private entries = new Map<string, Entry>();
  private listeners = new Set<() => void>();
  private seq = 0;
  private saving: Promise<void> = Promise.resolve();
  private loaded: Promise<void>;

  constructor(
    private storage: KV,
    private key: string,
    private send: (entry: Entry) => Promise<void>,
    private onRejected: (error: unknown) => void,
  ) {
    this.loaded = this.load();
  }

  private async load() {
    const raw = await this.storage.getItem(this.key).catch(() => null);
    if (!raw) return;
    for (const entry of JSON.parse(raw) as Entry[]) {
      this.seq = Math.max(this.seq, entry.seq);
      if (!this.entries.has(entry.path)) this.entries.set(entry.path, entry);
    }
    this.emit();
  }

  /** Resend everything left over from a previous session. */
  async replay() {
    await this.loaded;
    for (const entry of this.entries.values()) this.dispatch(entry);
  }

  write(path: string, data: object | null): Promise<void> {
    const entry = { path, data, seq: ++this.seq + Date.now() };
    this.entries.set(path, entry);
    this.emit();
    this.dispatch(entry);
    return this.persist();
  }

  pending = () => [...this.entries.values()];

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  }

  private dispatch(entry: Entry) {
    const settle = () => {
      // A newer write to the same document must stay queued.
      if (this.entries.get(entry.path)?.seq !== entry.seq) return;
      this.entries.delete(entry.path);
      this.emit();
      void this.persist();
    };
    // Never awaited by callers: offline, this promise stays pending until reconnect.
    this.send(entry).then(settle, (error) => {
      settle();
      this.onRejected(error);
    });
  }

  private persist() {
    this.saving = this.saving
      .then(() => this.loaded)
      .then(() =>
        this.entries.size ? this.storage.setItem(this.key, JSON.stringify(this.pending())) : this.storage.removeItem(this.key),
      )
      .catch(this.onRejected);
    return this.saving;
  }

  private emit() {
    this.listeners.forEach((l) => l());
  }
}

/** Server snapshot + unsent writes = what the user should see. */
export function overlay<T extends { id: string }>(base: T[], pending: Entry[], collection: string): T[] {
  const mine = pending.filter((e) => e.path.startsWith(collection + '/'));
  if (!mine.length) return base;
  const byId = new Map(base.map((item) => [item.id, item]));
  for (const e of mine) {
    const id = e.path.slice(collection.length + 1);
    if (e.data) byId.set(id, { ...(e.data as T), id });
    else byId.delete(id);
  }
  return [...byId.values()];
}

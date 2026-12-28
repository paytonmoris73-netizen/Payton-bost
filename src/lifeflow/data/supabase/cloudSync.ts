import type { AppData, Collection } from "../types";
import { emptyData, parseAppData } from "../validate";
import { supabase } from "./client";

/**
 * Cloud persistence for the data layer: the counterpart of the localStorage
 * `load`/`persist` pair in ../store.ts. Everything is stored as validated JSON in the
 * `records` table (see supabase/migrations/0001). Row-level security guarantees each call
 * only sees the signed-in user's rows, whatever this code asks for. `user_id` is filled in
 * by the database from the session, never by this code.
 */
export const RECORD_COLLECTIONS: readonly (Collection | "tasks" | "events")[] = [
  "tasks", "events", "notes", "goals", "habits", "decks", "quizzes", "sessions", "homework", "conversations",
];
type RecordCollection = (typeof RECORD_COLLECTIONS)[number];
type Item = { id: string };

function db() {
  if (!supabase) throw new Error("Cloud storage is not configured (local development mode).");
  return supabase;
}

/** Reads everything for the signed-in user. Unknown or malformed rows are dropped by parseAppData. */
export async function cloudLoad(): Promise<AppData> {
  const client = db();
  const [rows, profile] = await Promise.all([
    client.from("records").select("collection,data").limit(100000),
    client.from("profiles").select("settings").maybeSingle(),
  ]);
  if (rows.error) throw rows.error;
  if (profile.error) throw profile.error;
  const raw: Record<string, unknown> = { ...emptyData(), settings: profile.data?.settings ?? {} };
  for (const c of RECORD_COLLECTIONS) raw[c] = [];
  for (const r of rows.data ?? []) (raw[r.collection as string] as unknown[]).push(r.data);
  return parseAppData(raw);
}

export async function cloudIsEmpty(): Promise<boolean> {
  const { count, error } = await db().from("records").select("id", { count: "exact", head: true });
  if (error) throw error;
  return (count ?? 0) === 0;
}

/** Writes only what changed between two snapshots (compared by id and by JSON content). */
export async function cloudPush(prev: AppData, next: AppData): Promise<void> {
  const client = db();
  const upserts: { collection: string; id: string; data: unknown }[] = [];
  for (const c of RECORD_COLLECTIONS) {
    const before = new Map((prev[c as RecordCollection] as Item[]).map((x) => [x.id, x]));
    const after = next[c as RecordCollection] as Item[];
    const afterIds = new Set<string>();
    for (const item of after) {
      afterIds.add(item.id);
      const old = before.get(item.id);
      if (old !== item && JSON.stringify(old) !== JSON.stringify(item)) upserts.push({ collection: c, id: item.id, data: item });
    }
    const removed = [...before.keys()].filter((id) => !afterIds.has(id));
    if (removed.length) {
      const { error } = await client.from("records").delete().eq("collection", c).in("id", removed);
      if (error) throw error;
    }
  }
  if (upserts.length) {
    const { error } = await client.from("records").upsert(upserts, { onConflict: "user_id,collection,id" });
    if (error) throw error;
  }
  if (JSON.stringify(prev.settings) !== JSON.stringify(next.settings)) {
    const { error } = await client.from("profiles").upsert({ settings: next.settings }, { onConflict: "user_id" });
    if (error) throw error;
  }
}

/** Uploads to the private bucket under the user's own folder (the storage policy enforces this). */
export async function uploadAttachment(file: File): Promise<string> {
  const client = db();
  const { data } = await client.auth.getUser();
  if (!data.user) throw new Error("Not signed in.");
  const path = `${data.user.id}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]+/g, "_")}`;
  const { error } = await client.storage.from("attachments").upload(path, file, { contentType: file.type || undefined });
  if (error) throw error;
  return path;
}

/** Files are private: always open them through a short-lived signed link. */
export async function attachmentUrl(path: string, seconds = 300): Promise<string> {
  const { data, error } = await db().storage.from("attachments").createSignedUrl(path, seconds);
  if (error) throw error;
  return data.signedUrl;
}

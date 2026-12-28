import type { AppData } from "../types";
import { supabase } from "./client";
import { eventFromRow, eventToRow, settingsFromRow, settingsToRow, taskFromRow, taskToRow } from "./mappers";
import type { EventRow, ProfileRow, TaskRow } from "./mappers";

/**
 * Cloud persistence for the data layer: the counterpart of the localStorage
 * `load`/`persist` pair in ../store.ts. Row-level security in Postgres guarantees
 * each call only sees the signed-in user's rows, whatever this code asks for.
 *
 * Not yet wired into store.ts (that file is owned by the LifeFlow build thread);
 * see docs/supabase-setup.md for the planned seam. Covers tasks, events and
 * settings; other record types follow the same pattern.
 */
function client() {
  if (!supabase) throw new Error("Cloud storage is not configured (local development mode).");
  return supabase;
}

export async function loadCloud(): Promise<AppData> {
  const db = client();
  const [tasks, events, profile] = await Promise.all([
    db.from("tasks").select("*").order("created_at", { ascending: false }),
    db.from("events").select("*"),
    db.from("profiles").select("*").maybeSingle(),
  ]);
  if (tasks.error) throw tasks.error;
  if (events.error) throw events.error;
  if (profile.error) throw profile.error;
  return {
    version: 1,
    tasks: (tasks.data as TaskRow[]).map(taskFromRow),
    events: (events.data as EventRow[]).map(eventFromRow),
    settings: profile.data
      ? settingsFromRow(profile.data as ProfileRow)
      : { name: "", theme: "system", timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, weekStartsOn: 0, hour12: true, sidebarCollapsed: false },
  };
}

/** Writes a single changed record. `user_id` is filled in by the database from the session, never by the client. */
export async function saveTask(task: AppData["tasks"][number]) {
  const { error } = await client().from("tasks").upsert(taskToRow(task));
  if (error) throw error;
}
export async function removeTask(id: string) {
  const { error } = await client().from("tasks").delete().eq("id", id);
  if (error) throw error;
}
export async function saveEvent(event: AppData["events"][number]) {
  const { error } = await client().from("events").upsert(eventToRow(event));
  if (error) throw error;
}
export async function removeEvent(id: string) {
  const { error } = await client().from("events").delete().eq("id", id);
  if (error) throw error;
}
export async function saveSettings(settings: AppData["settings"]) {
  const { data } = await client().auth.getUser();
  if (!data.user) throw new Error("Not signed in.");
  const { error } = await client().from("profiles").upsert({ user_id: data.user.id, ...settingsToRow(settings) });
  if (error) throw error;
}

/** Uploads to the private bucket under the user's own folder (the storage policy enforces this). */
export async function uploadAttachment(file: File) {
  const db = client();
  const { data } = await db.auth.getUser();
  if (!data.user) throw new Error("Not signed in.");
  const path = `${data.user.id}/${crypto.randomUUID()}-${file.name.replace(/[^\w.\-]+/g, "_")}`;
  const { error } = await db.storage.from("attachments").upload(path, file, { contentType: file.type });
  if (error) throw error;
  return path;
}
/** Files are private: always open them through a short-lived signed link. */
export async function attachmentUrl(path: string, seconds = 300) {
  const { data, error } = await client().storage.from("attachments").createSignedUrl(path, seconds);
  if (error) throw error;
  return data.signedUrl;
}

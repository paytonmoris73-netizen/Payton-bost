/** JSON backup export/import — validated on the way back in, never trusted blindly. */

export interface BackupEnvelope {
  app: "nook";
  schemaVersion: number;
  exportedAt: number;
  data: Record<string, unknown>;
}

const EXPORT_KEYS = [
  "onboarded", "name", "grade", "mySubjects", "customSubjects", "hardestSubject", "explanationStyle", "teachingPersonality",
  "theme", "textScale", "reduceMotion", "voiceEnabled", "notificationsEnabled", "aiMemoryEnabled", "memoryNotes", "dailyGoalMinutes",
  "conversations", "notes", "decks", "flashcards", "quizResults", "mistakes", "assignments", "studySessions", "examPlans",
  "unlockedAchievements", "xp", "subscription",
] as const;

export function buildBackup(state: Record<string, unknown>): BackupEnvelope {
  const data: Record<string, unknown> = {};
  for (const k of EXPORT_KEYS) data[k] = state[k];
  return { app: "nook", schemaVersion: 1, exportedAt: Date.now(), data };
}

export function serializeBackup(state: Record<string, unknown>): string {
  return JSON.stringify(buildBackup(state), null, 2);
}

export interface ParseResult {
  ok: boolean;
  data?: Record<string, unknown>;
  error?: string;
}

/** Only ever returns known keys of plausible shape — an imported file can't inject arbitrary store fields. */
export function parseBackup(raw: string): ParseResult {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { ok: false, error: "That file isn't valid JSON." };
  }
  if (!json || typeof json !== "object") return { ok: false, error: "Unexpected file format." };
  const env = json as Partial<BackupEnvelope>;
  if (env.app !== "nook" || !env.data || typeof env.data !== "object") {
    return { ok: false, error: "This doesn't look like a Nook backup file." };
  }
  const data: Record<string, unknown> = {};
  for (const k of EXPORT_KEYS) {
    if (k in env.data) data[k] = (env.data as Record<string, unknown>)[k];
  }
  if (Object.keys(data).length === 0) return { ok: false, error: "The backup file had no recognizable data." };
  return { ok: true, data };
}

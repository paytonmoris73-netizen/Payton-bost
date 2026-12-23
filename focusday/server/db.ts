import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const dataDir = path.resolve(process.env.DATA_DIR || "data");
fs.mkdirSync(dataDir, { recursive: true });

export const db = new DatabaseSync(path.join(dataDir, "focusday.db"));
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    pass_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    stripe_customer_id TEXT UNIQUE,
    sub_status TEXT
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS email_verifications (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS password_resets (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS usage (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    day TEXT NOT NULL,
    kind TEXT NOT NULL,
    n INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, day, kind)
  );
  CREATE TABLE IF NOT EXISTS state (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    json TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );
`);

// Lightweight migrations for databases created before a column existed.
function addColumn(table: string, column: string, ddl: string) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (!cols.some((c) => c.name === column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${ddl}`);
}
addColumn("users", "email_verified_at", "INTEGER");
addColumn("users", "reminder_enabled", "INTEGER NOT NULL DEFAULT 0");
addColumn("users", "reminder_time", "TEXT"); // "HH:MM" in the user's own time zone
addColumn("users", "timezone", "TEXT"); // IANA name, e.g. "America/Chicago"
addColumn("users", "reminder_last_sent", "TEXT"); // the user's local date (YYYY-MM-DD) of the last send
addColumn("users", "unsub_token", "TEXT");
db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_users_unsub ON users(unsub_token)");

export interface User {
  id: number;
  email: string;
  pass_hash: string;
  stripe_customer_id: string | null;
  sub_status: string | null;
  email_verified_at: number | null;
  reminder_enabled: number;
  reminder_time: string | null;
  timezone: string | null;
  reminder_last_sent: string | null;
  unsub_token: string | null;
}

export const isPro = (u: Pick<User, "sub_status">) => u.sub_status === "active" || u.sub_status === "trialing";

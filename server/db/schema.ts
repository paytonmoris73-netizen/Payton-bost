import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = process.env.DATABASE_PATH || path.join(process.cwd(), 'leadguard.db');

let db: Database.Database;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    db.pragma('busy_timeout = 5000');
    runMigrations(db);
  }
  return db;
}

export function closeDb(): void {
  if (db) {
    db.close();
    db = undefined as unknown as Database.Database;
  }
}

function runMigrations(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const applied = new Set(
    db.prepare('SELECT version FROM schema_migrations').all()
      .map((r: any) => r.version as number)
  );

  for (const m of migrations) {
    if (!applied.has(m.version)) {
      db.transaction(() => {
        db.exec(m.sql);
        db.prepare('INSERT INTO schema_migrations (version) VALUES (?)').run(m.version);
      })();
    }
  }
}

const migrations: { version: number; sql: string }[] = [
  {
    version: 1,
    sql: `
      CREATE TABLE workspaces (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE websites (
        id TEXT PRIMARY KEY,
        workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        url TEXT NOT NULL,
        normalized_hostname TEXT NOT NULL,
        verified INTEGER NOT NULL DEFAULT 0,
        monitoring_enabled INTEGER NOT NULL DEFAULT 1,
        health TEXT NOT NULL DEFAULT 'unknown' CHECK (health IN ('healthy','warning','critical','offline','unknown')),
        check_interval_seconds INTEGER NOT NULL DEFAULT 300,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        last_checked_at TEXT,
        next_check_at TEXT
      );
      CREATE INDEX idx_websites_workspace ON websites(workspace_id);
      CREATE INDEX idx_websites_next_check ON websites(next_check_at) WHERE monitoring_enabled = 1;
      CREATE INDEX idx_websites_hostname ON websites(normalized_hostname);

      CREATE TABLE monitored_pages (
        id TEXT PRIMARY KEY,
        website_id TEXT NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
        url TEXT NOT NULL,
        page_type TEXT NOT NULL DEFAULT 'other' CHECK (page_type IN ('homepage','contact','booking','pricing','quote','services','other')),
        display_name TEXT NOT NULL,
        monitoring_enabled INTEGER NOT NULL DEFAULT 1,
        last_checked_at TEXT,
        last_status TEXT CHECK (last_status IN ('ok','warning','error') OR last_status IS NULL),
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX idx_monitored_pages_website ON monitored_pages(website_id);

      CREATE TABLE check_runs (
        id TEXT PRIMARY KEY,
        website_id TEXT NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
        page_id TEXT REFERENCES monitored_pages(id) ON DELETE SET NULL,
        check_type TEXT NOT NULL CHECK (check_type IN ('availability','page','ssl','links')),
        started_at TEXT NOT NULL,
        completed_at TEXT,
        status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running','success','warning','error')),
        http_status INTEGER,
        response_time_ms INTEGER,
        error_message TEXT,
        result_data TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX idx_check_runs_website ON check_runs(website_id);
      CREATE INDEX idx_check_runs_started ON check_runs(started_at);
      CREATE INDEX idx_check_runs_website_type ON check_runs(website_id, check_type, started_at);

      CREATE TABLE issues (
        id TEXT PRIMARY KEY,
        website_id TEXT NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
        page_id TEXT REFERENCES monitored_pages(id) ON DELETE SET NULL,
        issue_type TEXT NOT NULL CHECK (issue_type IN ('outage','page_down','slow_response','broken_link','ssl_expiring','ssl_error','content_stale')),
        severity TEXT NOT NULL CHECK (severity IN ('critical','warning','info')),
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','investigating','resolved')),
        first_detected_at TEXT NOT NULL DEFAULT (datetime('now')),
        last_detected_at TEXT NOT NULL DEFAULT (datetime('now')),
        resolved_at TEXT,
        consecutive_failures INTEGER NOT NULL DEFAULT 1,
        fingerprint TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX idx_issues_website ON issues(website_id);
      CREATE INDEX idx_issues_status ON issues(status);
      CREATE INDEX idx_issues_fingerprint ON issues(fingerprint);
      CREATE UNIQUE INDEX idx_issues_active_fingerprint ON issues(fingerprint) WHERE status != 'resolved';

      CREATE TABLE alert_events (
        id TEXT PRIMARY KEY,
        workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
        website_id TEXT NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
        issue_id TEXT REFERENCES issues(id) ON DELETE SET NULL,
        alert_type TEXT NOT NULL CHECK (alert_type IN ('critical','warning','info','resolved')),
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        read INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX idx_alert_events_workspace ON alert_events(workspace_id);
      CREATE INDEX idx_alert_events_read ON alert_events(workspace_id, read);
      CREATE INDEX idx_alert_events_created ON alert_events(created_at);

      CREATE TABLE monitoring_activity (
        id TEXT PRIMARY KEY,
        workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
        website_id TEXT REFERENCES websites(id) ON DELETE SET NULL,
        event_type TEXT NOT NULL,
        description TEXT NOT NULL,
        metadata TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX idx_activity_workspace ON monitoring_activity(workspace_id);
      CREATE INDEX idx_activity_created ON monitoring_activity(created_at);

      CREATE TABLE scan_rate_limits (
        ip_address TEXT PRIMARY KEY,
        scan_count INTEGER NOT NULL DEFAULT 1,
        window_start TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `,
  },
];

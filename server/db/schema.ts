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
  {
    version: 2,
    sql: `
      -- Performance baselines: stores learned normal behavior per website
      CREATE TABLE performance_baselines (
        id TEXT PRIMARY KEY,
        website_id TEXT NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
        metric_type TEXT NOT NULL CHECK (metric_type IN ('response_time','uptime_rate','error_rate','ssl_days_remaining','broken_link_count')),
        baseline_mean REAL NOT NULL,
        baseline_stddev REAL NOT NULL,
        sample_count INTEGER NOT NULL DEFAULT 0,
        window_hours INTEGER NOT NULL DEFAULT 168,
        last_calculated_at TEXT NOT NULL DEFAULT (datetime('now')),
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE UNIQUE INDEX idx_baselines_website_metric ON performance_baselines(website_id, metric_type);

      -- Anomalies detected by AI engine
      CREATE TABLE anomalies (
        id TEXT PRIMARY KEY,
        website_id TEXT NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
        anomaly_type TEXT NOT NULL CHECK (anomaly_type IN ('response_time_spike','response_time_degradation','error_rate_spike','availability_drop','ssl_expiry_accelerated','traffic_pattern_change','content_change')),
        severity TEXT NOT NULL CHECK (severity IN ('low','medium','high','critical')),
        metric_value REAL,
        baseline_value REAL,
        deviation_factor REAL,
        description TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','acknowledged','resolved','false_positive')),
        detected_at TEXT NOT NULL DEFAULT (datetime('now')),
        resolved_at TEXT,
        metadata TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX idx_anomalies_website ON anomalies(website_id);
      CREATE INDEX idx_anomalies_status ON anomalies(status);
      CREATE INDEX idx_anomalies_detected ON anomalies(detected_at);

      -- Predictive alerts: future problems the AI anticipates
      CREATE TABLE predictions (
        id TEXT PRIMARY KEY,
        website_id TEXT NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
        prediction_type TEXT NOT NULL CHECK (prediction_type IN ('ssl_expiry','performance_degradation','potential_outage','error_trend','capacity_concern')),
        severity TEXT NOT NULL CHECK (severity IN ('low','medium','high','critical')),
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        predicted_at TEXT,
        confidence REAL NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','acknowledged','mitigated','expired','occurred')),
        recommendation TEXT,
        metadata TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX idx_predictions_website ON predictions(website_id);
      CREATE INDEX idx_predictions_status ON predictions(status);

      -- AI-generated insights and recommendations
      CREATE TABLE insights (
        id TEXT PRIMARY KEY,
        workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
        website_id TEXT REFERENCES websites(id) ON DELETE CASCADE,
        insight_type TEXT NOT NULL CHECK (insight_type IN ('performance_trend','reliability_summary','security_recommendation','optimization_suggestion','weekly_digest','anomaly_pattern','cost_saving')),
        priority TEXT NOT NULL CHECK (priority IN ('low','medium','high','urgent')),
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        action_label TEXT,
        action_type TEXT,
        action_data TEXT,
        status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','viewed','acted','dismissed')),
        expires_at TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX idx_insights_workspace ON insights(workspace_id);
      CREATE INDEX idx_insights_status ON insights(status);

      -- Automation rules: user-configurable automated responses
      CREATE TABLE automation_rules (
        id TEXT PRIMARY KEY,
        workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        description TEXT,
        enabled INTEGER NOT NULL DEFAULT 1,
        trigger_type TEXT NOT NULL CHECK (trigger_type IN ('issue_detected','anomaly_detected','prediction_created','threshold_crossed','schedule','recovery_detected')),
        trigger_config TEXT NOT NULL DEFAULT '{}',
        conditions TEXT NOT NULL DEFAULT '[]',
        actions TEXT NOT NULL DEFAULT '[]',
        cooldown_minutes INTEGER NOT NULL DEFAULT 60,
        last_triggered_at TEXT,
        trigger_count INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX idx_automation_rules_workspace ON automation_rules(workspace_id);

      -- Automation execution log
      CREATE TABLE automation_executions (
        id TEXT PRIMARY KEY,
        rule_id TEXT NOT NULL REFERENCES automation_rules(id) ON DELETE CASCADE,
        workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
        website_id TEXT REFERENCES websites(id) ON DELETE SET NULL,
        trigger_event TEXT NOT NULL,
        actions_taken TEXT NOT NULL DEFAULT '[]',
        status TEXT NOT NULL CHECK (status IN ('success','partial','failed')),
        error_message TEXT,
        execution_time_ms INTEGER,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX idx_automation_exec_rule ON automation_executions(rule_id);
      CREATE INDEX idx_automation_exec_created ON automation_executions(created_at);

      -- Website health scores: composite AI-calculated scores
      CREATE TABLE health_scores (
        id TEXT PRIMARY KEY,
        website_id TEXT NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
        overall_score INTEGER NOT NULL CHECK (overall_score >= 0 AND overall_score <= 100),
        availability_score INTEGER NOT NULL CHECK (availability_score >= 0 AND availability_score <= 100),
        performance_score INTEGER NOT NULL CHECK (performance_score >= 0 AND performance_score <= 100),
        security_score INTEGER NOT NULL CHECK (security_score >= 0 AND security_score <= 100),
        seo_score INTEGER NOT NULL CHECK (seo_score >= 0 AND seo_score <= 100),
        factors TEXT NOT NULL DEFAULT '[]',
        calculated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX idx_health_scores_website ON health_scores(website_id);
      CREATE INDEX idx_health_scores_calculated ON health_scores(calculated_at);

      -- Content snapshots for change detection
      CREATE TABLE content_snapshots (
        id TEXT PRIMARY KEY,
        website_id TEXT NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
        page_url TEXT NOT NULL,
        content_hash TEXT NOT NULL,
        title TEXT,
        meta_description TEXT,
        word_count INTEGER,
        link_count INTEGER,
        snapshot_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX idx_content_snapshots_website ON content_snapshots(website_id, page_url, snapshot_at);

      -- Protection events log
      CREATE TABLE protection_events (
        id TEXT PRIMARY KEY,
        workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
        website_id TEXT REFERENCES websites(id) ON DELETE SET NULL,
        event_type TEXT NOT NULL CHECK (event_type IN ('threat_blocked','anomaly_detected','auto_remediation','prediction_alert','content_change','ssl_renewal_reminder','performance_optimization')),
        severity TEXT NOT NULL CHECK (severity IN ('low','medium','high','critical')),
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        automated_action TEXT,
        metadata TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX idx_protection_events_workspace ON protection_events(workspace_id);
      CREATE INDEX idx_protection_events_created ON protection_events(created_at);
    `,
  },
  {
    version: 3,
    sql: `
      -- Normalize timestamps that were written as ISO strings ("...T...Z") to
      -- SQLite's UTC text format, so time-window comparisons with
      -- datetime('now', ...) are correct. Values are converted, not removed.
      UPDATE check_runs SET started_at = datetime(started_at) WHERE started_at LIKE '%T%' AND datetime(started_at) IS NOT NULL;
      UPDATE check_runs SET completed_at = datetime(completed_at) WHERE completed_at LIKE '%T%' AND datetime(completed_at) IS NOT NULL;
      UPDATE websites SET last_checked_at = datetime(last_checked_at) WHERE last_checked_at LIKE '%T%' AND datetime(last_checked_at) IS NOT NULL;
      UPDATE monitored_pages SET last_checked_at = datetime(last_checked_at) WHERE last_checked_at LIKE '%T%' AND datetime(last_checked_at) IS NOT NULL;
      UPDATE anomalies SET resolved_at = datetime(resolved_at) WHERE resolved_at LIKE '%T%' AND datetime(resolved_at) IS NOT NULL;
      UPDATE scan_rate_limits SET window_start = datetime(window_start) WHERE window_start LIKE '%T%' AND datetime(window_start) IS NOT NULL;
    `,
  },
];

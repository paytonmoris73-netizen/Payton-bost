import { v4 as uuid } from 'uuid';
import { getDb } from '../db/schema.js';

export async function createAlert(
  workspaceId: string,
  websiteId: string,
  issueId: string | null,
  alertType: 'critical' | 'warning' | 'info' | 'resolved',
  title: string,
  message: string,
): Promise<string> {
  const db = getDb();

  if (issueId && alertType !== 'resolved') {
    const recent = db.prepare(
      `SELECT id FROM alert_events WHERE issue_id = ? AND alert_type = ? AND created_at > datetime('now', '-1 hour')`
    ).get(issueId, alertType) as any;
    if (recent) return recent.id;
  }

  const id = uuid();
  db.prepare(
    `INSERT INTO alert_events (id, workspace_id, website_id, issue_id, alert_type, title, message) VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(id, workspaceId, websiteId, issueId, alertType, title, message);

  db.prepare(
    `INSERT INTO monitoring_activity (id, workspace_id, website_id, event_type, description) VALUES (?, ?, ?, ?, ?)`
  ).run(uuid(), workspaceId, websiteId, `alert_${alertType}`, title);

  return id;
}

import { Router, Request, Response } from 'express';
import { getDb } from '../db/schema.js';

const router = Router();

router.get('/stats', (req: Request, res: Response) => {
  const db = getDb();
  const ws = req.workspaceId;

  const totalWebsites = (db.prepare('SELECT COUNT(*) as c FROM websites WHERE workspace_id = ?').get(ws) as any).c;
  const healthyWebsites = (db.prepare("SELECT COUNT(*) as c FROM websites WHERE workspace_id = ? AND health = 'healthy'").get(ws) as any).c;
  const activeIssues = (db.prepare("SELECT COUNT(*) as c FROM issues i JOIN websites w ON w.id = i.website_id WHERE w.workspace_id = ? AND i.status != 'resolved'").get(ws) as any).c;
  const unreadAlerts = (db.prepare('SELECT COUNT(*) as c FROM alert_events WHERE workspace_id = ? AND read = 0').get(ws) as any).c;

  const uptimeChecks = db.prepare(
    `SELECT status FROM check_runs cr JOIN websites w ON w.id = cr.website_id
     WHERE w.workspace_id = ? AND cr.check_type = 'availability' AND cr.started_at > datetime('now', '-7 days')`
  ).all(ws) as any[];

  const successChecks = uptimeChecks.filter(c => c.status === 'success').length;
  const uptimePercent = uptimeChecks.length > 0 ? Math.round((successChecks / uptimeChecks.length) * 10000) / 100 : null;

  const avgResponseTime = (db.prepare(
    `SELECT AVG(cr.response_time_ms) as avg_rt FROM check_runs cr JOIN websites w ON w.id = cr.website_id
     WHERE w.workspace_id = ? AND cr.check_type = 'availability' AND cr.response_time_ms IS NOT NULL AND cr.started_at > datetime('now', '-7 days')`
  ).get(ws) as any)?.avg_rt;

  const checksPerformed = (db.prepare(
    `SELECT COUNT(*) as c FROM check_runs cr JOIN websites w ON w.id = cr.website_id
     WHERE w.workspace_id = ? AND cr.started_at > datetime('now', '-7 days')`
  ).get(ws) as any).c;

  const issuesDetected7d = (db.prepare(
    `SELECT COUNT(*) as c FROM issues i JOIN websites w ON w.id = i.website_id
     WHERE w.workspace_id = ? AND i.first_detected_at > datetime('now', '-7 days')`
  ).get(ws) as any).c;

  const issuesResolved7d = (db.prepare(
    `SELECT COUNT(*) as c FROM issues i JOIN websites w ON w.id = i.website_id
     WHERE w.workspace_id = ? AND i.resolved_at > datetime('now', '-7 days')`
  ).get(ws) as any).c;

  res.json({
    totalWebsites,
    healthyWebsites,
    activeIssues,
    unreadAlerts,
    uptimePercent,
    avgResponseTime: avgResponseTime ? Math.round(avgResponseTime) : null,
    checksPerformed,
    issuesDetected7d,
    issuesResolved7d,
  });
});

router.get('/uptime-history', (req: Request, res: Response) => {
  const db = getDb();
  const parsed = parseInt(String(req.query.days ?? ''), 10);
  const days = Number.isFinite(parsed) && parsed >= 1 ? Math.min(parsed, 90) : 14;

  const data = db.prepare(
    `SELECT DATE(cr.started_at) as date,
      ROUND(100.0 * SUM(CASE WHEN cr.status = 'success' THEN 1 ELSE 0 END) / COUNT(*), 2) as uptime,
      ROUND(AVG(cr.response_time_ms), 0) as avg_response_time
     FROM check_runs cr JOIN websites w ON w.id = cr.website_id
     WHERE w.workspace_id = ? AND cr.check_type = 'availability' AND cr.started_at > datetime('now', '-' || ? || ' days')
     GROUP BY DATE(cr.started_at) ORDER BY date`
  ).all(req.workspaceId, days);

  res.json({ data, days });
});

router.get('/recent-activity', (req: Request, res: Response) => {
  const db = getDb();
  const activity = db.prepare(
    `SELECT ma.*, w.name as website_name FROM monitoring_activity ma
     LEFT JOIN websites w ON w.id = ma.website_id
     WHERE ma.workspace_id = ? ORDER BY ma.created_at DESC LIMIT 20`
  ).all(req.workspaceId);

  res.json({ activity });
});

export default router;

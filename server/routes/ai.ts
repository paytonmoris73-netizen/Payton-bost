import { Router, Request, Response } from 'express';
import { getDb } from '../db/schema.js';
import { toSqlTime } from '../lib/time.js';
import { calculateHealthScore, generateInsights } from '../services/aiEngine.js';
import { getProtectionSummary, getProtectionTimeline } from '../services/protectionService.js';

const router = Router();

// GET /api/ai/protection-summary — overall protection dashboard
router.get('/protection-summary', (req: Request, res: Response) => {
  const workspaceId = (req as any).workspaceId;
  const summary = getProtectionSummary(workspaceId);
  res.json(summary);
});

// GET /api/ai/protection-timeline — protection event timeline
router.get('/protection-timeline', (req: Request, res: Response) => {
  const workspaceId = (req as any).workspaceId;
  const limit = Math.min(Math.max(parseInt(req.query.limit as string) || 50, 1), 200);
  const timeline = getProtectionTimeline(workspaceId, limit);
  res.json({ events: timeline });
});

// GET /api/ai/anomalies — list anomalies
router.get('/anomalies', (req: Request, res: Response) => {
  const workspaceId = (req as any).workspaceId;
  const db = getDb();
  const status = req.query.status as string || undefined;

  let query = `SELECT a.*, w.name as website_name FROM anomalies a JOIN websites w ON w.id = a.website_id WHERE w.workspace_id = ?`;
  const params: any[] = [workspaceId];

  if (status) {
    query += ' AND a.status = ?';
    params.push(status);
  }

  query += ' ORDER BY a.detected_at DESC LIMIT 100';
  const anomalies = db.prepare(query).all(...params);
  res.json({ anomalies });
});

// PATCH /api/ai/anomalies/:id/status — update anomaly status
router.patch('/anomalies/:id/status', (req: Request, res: Response) => {
  const workspaceId = (req as any).workspaceId;
  const db = getDb();
  const { status } = req.body;
  const validStatuses = ['active', 'acknowledged', 'resolved', 'false_positive'];
  if (!validStatuses.includes(status)) {
    res.status(400).json({ error: 'Invalid status' });
    return;
  }

  const existing = db.prepare(
    `SELECT a.id FROM anomalies a JOIN websites w ON w.id = a.website_id WHERE a.id = ? AND w.workspace_id = ?`
  ).get(req.params.id, workspaceId);
  if (!existing) {
    res.status(404).json({ error: 'Anomaly not found' });
    return;
  }

  const resolvedAt = (status === 'resolved' || status === 'false_positive') ? toSqlTime() : null;
  db.prepare(`UPDATE anomalies SET status = ?, resolved_at = COALESCE(?, resolved_at) WHERE id = ?`)
    .run(status, resolvedAt, req.params.id);

  res.json({ updated: true });
});

// GET /api/ai/predictions — list predictions
router.get('/predictions', (req: Request, res: Response) => {
  const workspaceId = (req as any).workspaceId;
  const db = getDb();

  const predictions = db.prepare(
    `SELECT p.*, w.name as website_name FROM predictions p JOIN websites w ON w.id = p.website_id WHERE w.workspace_id = ? ORDER BY p.created_at DESC LIMIT 50`
  ).all(workspaceId);

  res.json({ predictions });
});

// PATCH /api/ai/predictions/:id/status
router.patch('/predictions/:id/status', (req: Request, res: Response) => {
  const workspaceId = (req as any).workspaceId;
  const db = getDb();
  const { status } = req.body;
  const validStatuses = ['active', 'acknowledged', 'mitigated', 'expired', 'occurred'];
  if (!validStatuses.includes(status)) {
    res.status(400).json({ error: 'Invalid status' });
    return;
  }

  const existing = db.prepare(
    `SELECT p.id FROM predictions p JOIN websites w ON w.id = p.website_id WHERE p.id = ? AND w.workspace_id = ?`
  ).get(req.params.id, workspaceId);
  if (!existing) {
    res.status(404).json({ error: 'Prediction not found' });
    return;
  }

  db.prepare(`UPDATE predictions SET status = ? WHERE id = ?`).run(status, req.params.id);
  res.json({ updated: true });
});

// GET /api/ai/insights — list insights
router.get('/insights', (req: Request, res: Response) => {
  const workspaceId = (req as any).workspaceId;
  const db = getDb();

  const insights = db.prepare(
    `SELECT * FROM insights WHERE workspace_id = ? AND (expires_at IS NULL OR expires_at > datetime('now')) ORDER BY created_at DESC LIMIT 50`
  ).all(workspaceId);

  res.json({ insights });
});

// PATCH /api/ai/insights/:id/status
router.patch('/insights/:id/status', (req: Request, res: Response) => {
  const workspaceId = (req as any).workspaceId;
  const db = getDb();
  const { status } = req.body;
  const validStatuses = ['new', 'viewed', 'acted', 'dismissed'];
  if (!validStatuses.includes(status)) {
    res.status(400).json({ error: 'Invalid status' });
    return;
  }

  const existing = db.prepare(
    `SELECT id FROM insights WHERE id = ? AND workspace_id = ?`
  ).get(req.params.id, workspaceId);
  if (!existing) {
    res.status(404).json({ error: 'Insight not found' });
    return;
  }

  db.prepare(`UPDATE insights SET status = ? WHERE id = ?`).run(status, req.params.id);
  res.json({ updated: true });
});

// GET /api/ai/health-scores/:websiteId — get health score for a website
router.get('/health-scores/:websiteId', (req: Request, res: Response) => {
  const db = getDb();
  const websiteId = Array.isArray(req.params.websiteId) ? req.params.websiteId[0] : req.params.websiteId;

  const latest = db.prepare(
    `SELECT * FROM health_scores WHERE website_id = ? ORDER BY calculated_at DESC LIMIT 1`
  ).get(websiteId) as any;

  if (!latest) {
    const score = calculateHealthScore(websiteId);
    res.json(score);
    return;
  }

  const history = db.prepare(
    `SELECT overall_score, calculated_at FROM health_scores WHERE website_id = ? ORDER BY calculated_at DESC LIMIT 30`
  ).all(websiteId);

  res.json({
    overall: latest.overall_score,
    availability: latest.availability_score,
    performance: latest.performance_score,
    security: latest.security_score,
    seo: latest.seo_score,
    factors: JSON.parse(latest.factors || '[]'),
    calculatedAt: latest.calculated_at,
    history,
  });
});

// POST /api/ai/generate-insights — manually trigger insight generation
router.post('/generate-insights', (req: Request, res: Response) => {
  const workspaceId = (req as any).workspaceId;
  generateInsights(workspaceId);
  res.json({ generated: true });
});

export default router;

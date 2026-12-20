import { Router, Request, Response } from 'express';
import { v4 as uuid } from 'uuid';
import { getDb } from '../db/schema.js';
import { validateUrl, normalizeHostname } from '../services/urlValidator.js';
import { runAvailabilityCheck, runPageCheck } from '../services/monitor.js';

const router = Router();
const p = (v: string | string[] | undefined): string => Array.isArray(v) ? v[0] : v || '';

router.get('/', (req: Request, res: Response) => {
  const db = getDb();
  const websites = db.prepare(
    `SELECT w.*, (SELECT COUNT(*) FROM issues i WHERE i.website_id = w.id AND i.status != 'resolved') as active_issues,
     (SELECT AVG(cr.response_time_ms) FROM check_runs cr WHERE cr.website_id = w.id AND cr.check_type = 'availability' AND cr.started_at > datetime('now', '-24 hours') AND cr.response_time_ms IS NOT NULL) as avg_response_time
     FROM websites w WHERE w.workspace_id = ? ORDER BY w.created_at DESC`
  ).all(req.workspaceId);
  res.json({ websites });
});

router.get('/:id', (req: Request, res: Response) => {
  const db = getDb();
  const website = db.prepare(
    `SELECT w.*, (SELECT COUNT(*) FROM issues i WHERE i.website_id = w.id AND i.status != 'resolved') as active_issues
     FROM websites w WHERE w.id = ? AND w.workspace_id = ?`
  ).get(p(req.params.id), req.workspaceId);

  if (!website) return res.status(404).json({ error: 'Website not found' });

  const pages = db.prepare('SELECT * FROM monitored_pages WHERE website_id = ? ORDER BY created_at').all(p(req.params.id));
  const recentChecks = db.prepare(
    `SELECT * FROM check_runs WHERE website_id = ? ORDER BY started_at DESC LIMIT 50`
  ).all(p(req.params.id));

  res.json({ website, pages, recentChecks });
});

router.post('/', async (req: Request, res: Response) => {
  const { name, url, pages } = req.body;

  if (!name || typeof name !== 'string' || name.trim().length < 1) {
    return res.status(400).json({ error: 'Website name is required' });
  }
  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'Website URL is required' });
  }

  const validation = await validateUrl(url);
  if (!validation.valid) {
    return res.status(400).json({ error: validation.error });
  }

  const db = getDb();
  const hostname = normalizeHostname(validation.normalizedUrl!);

  const existing = db.prepare('SELECT id FROM websites WHERE normalized_hostname = ? AND workspace_id = ?')
    .get(hostname, req.workspaceId);
  if (existing) {
    return res.status(409).json({ error: 'A website with this hostname is already being monitored' });
  }

  const websiteId = uuid();
  db.prepare(
    `INSERT INTO websites (id, workspace_id, name, url, normalized_hostname, next_check_at)
     VALUES (?, ?, ?, ?, ?, datetime('now'))`
  ).run(websiteId, req.workspaceId, name.trim(), validation.normalizedUrl, hostname);

  const homepageId = uuid();
  db.prepare(
    `INSERT INTO monitored_pages (id, website_id, url, page_type, display_name) VALUES (?, ?, '/', 'homepage', 'Homepage')`
  ).run(homepageId, websiteId);

  if (Array.isArray(pages)) {
    for (const p of pages) {
      if (p.url && p.name) {
        db.prepare(
          `INSERT INTO monitored_pages (id, website_id, url, page_type, display_name) VALUES (?, ?, ?, ?, ?)`
        ).run(uuid(), websiteId, p.url, p.type || 'other', p.name);
      }
    }
  }

  db.prepare(
    `INSERT INTO monitoring_activity (id, workspace_id, website_id, event_type, description) VALUES (?, ?, ?, 'website_added', ?)`
  ).run(uuid(), req.workspaceId, websiteId, `Added ${name.trim()} for monitoring`);

  const website = db.prepare('SELECT * FROM websites WHERE id = ?').get(websiteId);
  const allPages = db.prepare('SELECT * FROM monitored_pages WHERE website_id = ?').all(websiteId);

  res.status(201).json({ website, pages: allPages });
});

router.put('/:id', async (req: Request, res: Response) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM websites WHERE id = ? AND workspace_id = ?')
    .get(p(req.params.id), req.workspaceId) as any;
  if (!existing) return res.status(404).json({ error: 'Website not found' });

  const { name, url, checkIntervalSeconds } = req.body;

  if (url) {
    const validation = await validateUrl(url);
    if (!validation.valid) return res.status(400).json({ error: validation.error });
    db.prepare('UPDATE websites SET url = ?, normalized_hostname = ?, updated_at = datetime(\'now\') WHERE id = ?')
      .run(validation.normalizedUrl, normalizeHostname(validation.normalizedUrl!), p(req.params.id));
  }
  if (name) {
    db.prepare('UPDATE websites SET name = ?, updated_at = datetime(\'now\') WHERE id = ?').run(name.trim(), p(req.params.id));
  }
  if (checkIntervalSeconds && Number.isInteger(checkIntervalSeconds) && checkIntervalSeconds >= 60) {
    db.prepare('UPDATE websites SET check_interval_seconds = ?, updated_at = datetime(\'now\') WHERE id = ?')
      .run(checkIntervalSeconds, p(req.params.id));
  }

  const website = db.prepare('SELECT * FROM websites WHERE id = ?').get(p(req.params.id));
  res.json({ website });
});

router.delete('/:id', (req: Request, res: Response) => {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM websites WHERE id = ? AND workspace_id = ?')
    .get(p(req.params.id), req.workspaceId);
  if (!existing) return res.status(404).json({ error: 'Website not found' });

  db.prepare('DELETE FROM websites WHERE id = ?').run(p(req.params.id));
  res.json({ deleted: true });
});

router.post('/:id/monitoring/pause', (req: Request, res: Response) => {
  const db = getDb();
  const r = db.prepare('UPDATE websites SET monitoring_enabled = 0, updated_at = datetime(\'now\') WHERE id = ? AND workspace_id = ?')
    .run(p(req.params.id), req.workspaceId);
  if (r.changes === 0) return res.status(404).json({ error: 'Website not found' });
  res.json({ monitoringEnabled: false });
});

router.post('/:id/monitoring/resume', (req: Request, res: Response) => {
  const db = getDb();
  const r = db.prepare(`UPDATE websites SET monitoring_enabled = 1, next_check_at = datetime('now'), updated_at = datetime('now') WHERE id = ? AND workspace_id = ?`)
    .run(p(req.params.id), req.workspaceId);
  if (r.changes === 0) return res.status(404).json({ error: 'Website not found' });
  res.json({ monitoringEnabled: true });
});

router.post('/:id/check', async (req: Request, res: Response) => {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM websites WHERE id = ? AND workspace_id = ?')
    .get(p(req.params.id), req.workspaceId);
  if (!existing) return res.status(404).json({ error: 'Website not found' });

  try {
    const result = await runAvailabilityCheck(p(req.params.id) as string);
    res.json({ result });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id/history', (req: Request, res: Response) => {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM websites WHERE id = ? AND workspace_id = ?')
    .get(p(req.params.id), req.workspaceId);
  if (!existing) return res.status(404).json({ error: 'Website not found' });

  const days = Math.min(parseInt(req.query.days as string) || 7, 90);
  const checks = db.prepare(
    `SELECT id, check_type, started_at, status, http_status, response_time_ms, error_message
     FROM check_runs WHERE website_id = ? AND started_at > datetime('now', '-' || ? || ' days')
     ORDER BY started_at DESC`
  ).all(p(req.params.id), days);

  res.json({ checks, days });
});

router.post('/:id/pages', async (req: Request, res: Response) => {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM websites WHERE id = ? AND workspace_id = ?')
    .get(p(req.params.id), req.workspaceId);
  if (!existing) return res.status(404).json({ error: 'Website not found' });

  const { url, name, type } = req.body;
  if (!url || !name) return res.status(400).json({ error: 'Page URL and name are required' });

  const pageId = uuid();
  db.prepare('INSERT INTO monitored_pages (id, website_id, url, page_type, display_name) VALUES (?, ?, ?, ?, ?)')
    .run(pageId, p(req.params.id), url, type || 'other', name);

  const page = db.prepare('SELECT * FROM monitored_pages WHERE id = ?').get(pageId);
  res.status(201).json({ page });
});

router.delete('/:websiteId/pages/:pageId', (req: Request, res: Response) => {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM websites WHERE id = ? AND workspace_id = ?')
    .get(p(req.params.websiteId), req.workspaceId);
  if (!existing) return res.status(404).json({ error: 'Website not found' });

  const r = db.prepare('DELETE FROM monitored_pages WHERE id = ? AND website_id = ?')
    .run(p(req.params.pageId), p(req.params.websiteId));
  if (r.changes === 0) return res.status(404).json({ error: 'Page not found' });
  res.json({ deleted: true });
});

export default router;

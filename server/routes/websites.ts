import { Router, Request, Response } from 'express';
import { v4 as uuid } from 'uuid';
import { getDb } from '../db/schema.js';
import { validateUrl, normalizeHostname } from '../services/urlValidator.js';
import { runAvailabilityCheck, runPageCheck } from '../services/monitor.js';

const router = Router();
const p = (v: string | string[] | undefined): string => Array.isArray(v) ? v[0] : v || '';

const PAGE_TYPES = new Set(['homepage', 'contact', 'booking', 'pricing', 'quote', 'services', 'other']);
const MIN_INTERVAL_SECONDS = 60;
const MAX_INTERVAL_SECONDS = 86400;
const MAX_NAME_LENGTH = 100;
const MAX_PAGES_PER_WEBSITE = 25;

/**
 * Checks a monitored page entry. The page URL must be a path on the website
 * itself ("/contact") or a full URL on the same host, so page checks can't
 * be pointed at another server.
 */
function validatePageInput(
  raw: any, websiteUrl: string,
): { ok: true; url: string; name: string; type: string } | { ok: false; error: string } {
  if (!raw || typeof raw.url !== 'string' || typeof raw.name !== 'string') {
    return { ok: false, error: 'Page URL and name are required' };
  }
  const name = raw.name.trim();
  if (!name || name.length > MAX_NAME_LENGTH) {
    return { ok: false, error: `Page name must be 1 to ${MAX_NAME_LENGTH} characters` };
  }
  const type = raw.type === undefined || raw.type === null || raw.type === '' ? 'other' : raw.type;
  if (typeof type !== 'string' || !PAGE_TYPES.has(type)) {
    return { ok: false, error: `Page type must be one of: ${[...PAGE_TYPES].join(', ')}` };
  }
  const input = raw.url.trim();
  let resolved: URL;
  try {
    resolved = new URL(input, websiteUrl);
  } catch {
    return { ok: false, error: 'Page URL is not valid' };
  }
  const site = new URL(websiteUrl);
  if (resolved.hostname.toLowerCase() !== site.hostname.toLowerCase() || !['http:', 'https:'].includes(resolved.protocol)) {
    return { ok: false, error: 'Page URL must be on the same website' };
  }
  const path = `${resolved.pathname}${resolved.search}` || '/';
  return { ok: true, url: path, name, type };
}

function parseDays(value: unknown, fallback: number): number {
  const n = parseInt(String(value ?? ''), 10);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return Math.min(n, 90);
}

router.get('/', (req: Request, res: Response) => {
  const db = getDb();
  const websites = db.prepare(
    `SELECT w.*, (SELECT COUNT(*) FROM issues i WHERE i.website_id = w.id AND i.status != 'resolved') as active_issues,
     (SELECT ROUND(AVG(cr.response_time_ms)) FROM check_runs cr WHERE cr.website_id = w.id AND cr.check_type = 'availability' AND cr.started_at > datetime('now', '-24 hours') AND cr.response_time_ms IS NOT NULL) as avg_response_time,
     (SELECT ROUND(100.0 * SUM(CASE WHEN cr.status = 'success' THEN 1 ELSE 0 END) / COUNT(*), 2) FROM check_runs cr
        WHERE cr.website_id = w.id AND cr.check_type = 'availability' AND cr.status != 'running' AND cr.started_at > datetime('now', '-7 days')) as uptime_percent
     FROM websites w WHERE w.workspace_id = ? ORDER BY w.created_at DESC`
  ).all(req.workspaceId);
  res.json({ websites });
});

router.get('/:id', (req: Request, res: Response) => {
  const db = getDb();
  const website = db.prepare(
    `SELECT w.*, (SELECT COUNT(*) FROM issues i WHERE i.website_id = w.id AND i.status != 'resolved') as active_issues,
     (SELECT ROUND(100.0 * SUM(CASE WHEN cr.status = 'success' THEN 1 ELSE 0 END) / COUNT(*), 2) FROM check_runs cr
        WHERE cr.website_id = w.id AND cr.check_type = 'availability' AND cr.status != 'running' AND cr.started_at > datetime('now', '-7 days')) as uptime_percent,
     (SELECT ROUND(AVG(cr.response_time_ms)) FROM check_runs cr
        WHERE cr.website_id = w.id AND cr.check_type = 'availability' AND cr.response_time_ms IS NOT NULL AND cr.started_at > datetime('now', '-24 hours')) as avg_response_time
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
  if (name.trim().length > MAX_NAME_LENGTH) {
    return res.status(400).json({ error: `Website name must be ${MAX_NAME_LENGTH} characters or fewer` });
  }
  if (pages !== undefined && (!Array.isArray(pages) || pages.length > MAX_PAGES_PER_WEBSITE)) {
    return res.status(400).json({ error: `Pages must be a list of up to ${MAX_PAGES_PER_WEBSITE} entries` });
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

  const extraPages: { url: string; name: string; type: string }[] = [];
  for (const raw of Array.isArray(pages) ? pages : []) {
    const page = validatePageInput(raw, validation.normalizedUrl!);
    if (!page.ok) return res.status(400).json({ error: page.error });
    if (page.url !== '/') extraPages.push(page);
  }

  const existing = db.prepare('SELECT id FROM websites WHERE normalized_hostname = ? AND workspace_id = ?')
    .get(hostname, req.workspaceId);
  if (existing) {
    return res.status(409).json({ error: 'A website with this hostname is already being monitored' });
  }

  const websiteId = uuid();
  // One transaction, so a failure part-way never leaves a website without its pages.
  db.transaction(() => {
    db.prepare(
      `INSERT INTO websites (id, workspace_id, name, url, normalized_hostname, next_check_at)
       VALUES (?, ?, ?, ?, ?, datetime('now'))`
    ).run(websiteId, req.workspaceId, name.trim(), validation.normalizedUrl, hostname);

    db.prepare(
      `INSERT INTO monitored_pages (id, website_id, url, page_type, display_name) VALUES (?, ?, '/', 'homepage', 'Homepage')`
    ).run(uuid(), websiteId);

    for (const page of extraPages) {
      db.prepare(
        `INSERT INTO monitored_pages (id, website_id, url, page_type, display_name) VALUES (?, ?, ?, ?, ?)`
      ).run(uuid(), websiteId, page.url, page.type, page.name);
    }

    db.prepare(
      `INSERT INTO monitoring_activity (id, workspace_id, website_id, event_type, description) VALUES (?, ?, ?, 'website_added', ?)`
    ).run(uuid(), req.workspaceId, websiteId, `Added ${name.trim()} for monitoring`);
  })();

  const website = db.prepare('SELECT * FROM websites WHERE id = ?').get(websiteId);
  const allPages = db.prepare('SELECT * FROM monitored_pages WHERE website_id = ?').all(websiteId);

  res.status(201).json({ website, pages: allPages });
});

router.put('/:id', async (req: Request, res: Response) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM websites WHERE id = ? AND workspace_id = ?')
    .get(p(req.params.id), req.workspaceId) as any;
  if (!existing) return res.status(404).json({ error: 'Website not found' });

  const { name, url, checkIntervalSeconds } = req.body ?? {};

  // Validate everything first, then apply, so a bad field never leaves a half-saved update.
  if (name !== undefined && (typeof name !== 'string' || !name.trim() || name.trim().length > MAX_NAME_LENGTH)) {
    return res.status(400).json({ error: `Website name must be 1 to ${MAX_NAME_LENGTH} characters` });
  }
  if (checkIntervalSeconds !== undefined && (!Number.isInteger(checkIntervalSeconds)
      || checkIntervalSeconds < MIN_INTERVAL_SECONDS || checkIntervalSeconds > MAX_INTERVAL_SECONDS)) {
    return res.status(400).json({ error: `Check interval must be a whole number of seconds from ${MIN_INTERVAL_SECONDS} to ${MAX_INTERVAL_SECONDS}` });
  }
  let newUrl: { normalizedUrl: string; hostname: string } | null = null;
  if (url !== undefined) {
    if (typeof url !== 'string') return res.status(400).json({ error: 'Website URL must be text' });
    const validation = await validateUrl(url);
    if (!validation.valid) return res.status(400).json({ error: validation.error });
    const hostname = normalizeHostname(validation.normalizedUrl!);
    const duplicate = db.prepare('SELECT id FROM websites WHERE normalized_hostname = ? AND workspace_id = ? AND id != ?')
      .get(hostname, req.workspaceId, p(req.params.id));
    if (duplicate) return res.status(409).json({ error: 'A website with this hostname is already being monitored' });
    newUrl = { normalizedUrl: validation.normalizedUrl!, hostname };
  }

  db.transaction(() => {
    if (newUrl) {
      db.prepare('UPDATE websites SET url = ?, normalized_hostname = ?, updated_at = datetime(\'now\') WHERE id = ?')
        .run(newUrl.normalizedUrl, newUrl.hostname, p(req.params.id));
    }
    if (name !== undefined) {
      db.prepare('UPDATE websites SET name = ?, updated_at = datetime(\'now\') WHERE id = ?').run(name.trim(), p(req.params.id));
    }
    if (checkIntervalSeconds !== undefined) {
      db.prepare('UPDATE websites SET check_interval_seconds = ?, updated_at = datetime(\'now\') WHERE id = ?')
        .run(checkIntervalSeconds, p(req.params.id));
    }
  })();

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
    console.error(`[websites] Manual check failed for ${p(req.params.id)}:`, err);
    res.status(500).json({ error: 'The check could not be run. Please try again.' });
  }
});

router.get('/:id/history', (req: Request, res: Response) => {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM websites WHERE id = ? AND workspace_id = ?')
    .get(p(req.params.id), req.workspaceId);
  if (!existing) return res.status(404).json({ error: 'Website not found' });

  const days = parseDays(req.query.days, 7);
  const checks = db.prepare(
    `SELECT id, check_type, started_at, status, http_status, response_time_ms, error_message
     FROM check_runs WHERE website_id = ? AND started_at > datetime('now', '-' || ? || ' days')
     ORDER BY started_at DESC`
  ).all(p(req.params.id), days);

  res.json({ checks, days });
});

router.post('/:id/pages', async (req: Request, res: Response) => {
  const db = getDb();
  const existing = db.prepare('SELECT id, url FROM websites WHERE id = ? AND workspace_id = ?')
    .get(p(req.params.id), req.workspaceId) as any;
  if (!existing) return res.status(404).json({ error: 'Website not found' });

  const page = validatePageInput(req.body, existing.url);
  if (!page.ok) return res.status(400).json({ error: page.error });

  const count = (db.prepare('SELECT COUNT(*) as c FROM monitored_pages WHERE website_id = ?').get(existing.id) as any).c;
  if (count >= MAX_PAGES_PER_WEBSITE) {
    return res.status(400).json({ error: `A website can have up to ${MAX_PAGES_PER_WEBSITE} monitored pages` });
  }
  const duplicate = db.prepare('SELECT id FROM monitored_pages WHERE website_id = ? AND url = ?').get(existing.id, page.url);
  if (duplicate) return res.status(409).json({ error: 'This page is already being monitored' });

  const pageId = uuid();
  db.prepare('INSERT INTO monitored_pages (id, website_id, url, page_type, display_name) VALUES (?, ?, ?, ?, ?)')
    .run(pageId, existing.id, page.url, page.type, page.name);

  const created = db.prepare('SELECT * FROM monitored_pages WHERE id = ?').get(pageId);
  res.status(201).json({ page: created });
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

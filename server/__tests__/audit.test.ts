import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { v4 as uuid } from 'uuid';
import { startTestServer, makeRequester, type TestServer } from './helpers/testServer';
import { toSqlTime, parseDbTime, hoursSince } from '../lib/time';

let server: TestServer;
let db: any;
let websiteId: string;

beforeAll(async () => {
  server = await startTestServer();
  const schema = await import('../db/schema.js');
  db = schema.getDb();
  // Touch an authenticated route so the dev workspace exists, then add a
  // website row directly (no DNS lookup needed).
  await req('/dashboard/stats');
  websiteId = uuid();
  db.prepare(`INSERT INTO websites (id, workspace_id, name, url, normalized_hostname, monitoring_enabled)
    VALUES (?, 'ws_dev_default', 'Audit Site', 'https://audit.example.com', 'audit.example.com', 0)`).run(websiteId);
});
afterAll(async () => { await server?.close(); });

const req = makeRequester(() => server.base);

describe('Timestamp helpers', () => {
  it('writes the same text format as SQLite datetime()', () => {
    const fromSqlite = db.prepare(`SELECT datetime('now') as t`).get().t as string;
    expect(toSqlTime()).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    expect(toSqlTime().slice(0, 10)).toBe(fromSqlite.slice(0, 10));
  });

  it('reads SQLite timestamps as UTC, not local time', () => {
    expect(parseDbTime('2026-12-25 06:00:00')).toBe(Date.UTC(2026, 11, 25, 6, 0, 0));
    expect(parseDbTime('2026-12-25T06:00:00.000Z')).toBe(Date.UTC(2026, 11, 25, 6, 0, 0));
    expect(hoursSince(null)).toBe(Infinity);
  });

  it('keeps 24-hour windows correct for checks written by the monitor', () => {
    const id = uuid();
    const oldTime = toSqlTime(new Date(Date.now() - 24 * 3600 * 1000 - 5 * 60 * 1000)); // 24h 5m ago
    db.prepare(`INSERT INTO check_runs (id, website_id, check_type, started_at, status) VALUES (?, ?, 'availability', ?, 'success')`)
      .run(id, websiteId, oldTime);
    const inWindow = db.prepare(`SELECT COUNT(*) as c FROM check_runs WHERE id = ? AND started_at > datetime('now', '-24 hours')`).get(id).c;
    expect(inWindow).toBe(0);
    db.prepare('DELETE FROM check_runs WHERE id = ?').run(id);
  });
});

describe('Request handling', () => {
  it('returns 400, not 500, for a body that is not valid JSON', async () => {
    const res = await fetch(`${server.base}/websites`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"name": ',
    });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/not valid JSON/);
  });

  it('returns JSON 404 for unknown API routes', async () => {
    const { status, body } = await req('/does-not-exist');
    expect(status).toBe(404);
    expect(body.error).toBe('Not found');
  });

  it('clamps negative history days instead of building a broken query', async () => {
    const { status, body } = await req(`/websites/${websiteId}/history?days=-5`);
    expect(status).toBe(200);
    expect(body.days).toBe(7);
  });

  it('includes uptime and response time on the website details', async () => {
    const { status, body } = await req(`/websites/${websiteId}`);
    expect(status).toBe(200);
    expect(body.website).toHaveProperty('uptime_percent');
    expect(body.website).toHaveProperty('avg_response_time');
  });
});

describe('Website updates', () => {
  it('rejects a non-text name with 400 instead of crashing', async () => {
    const { status } = await req(`/websites/${websiteId}`, { method: 'PUT', body: JSON.stringify({ name: 42 }) });
    expect(status).toBe(400);
  });

  it('rejects check intervals outside 60 seconds to 1 day', async () => {
    for (const checkIntervalSeconds of [5, 999999, 1.5]) {
      const { status } = await req(`/websites/${websiteId}`, { method: 'PUT', body: JSON.stringify({ checkIntervalSeconds }) });
      expect(status).toBe(400);
    }
    const ok = await req(`/websites/${websiteId}`, { method: 'PUT', body: JSON.stringify({ checkIntervalSeconds: 600, name: 'Renamed' }) });
    expect(ok.status).toBe(200);
    expect(ok.body.website.check_interval_seconds).toBe(600);
    expect(ok.body.website.name).toBe('Renamed');
  });
});

describe('Monitored pages', () => {
  it('rejects a page on another host (SSRF)', async () => {
    for (const url of ['http://169.254.169.254/latest/meta-data', 'https://evil.example.org/', '//evil.example.org/x']) {
      const { status, body } = await req(`/websites/${websiteId}/pages`, {
        method: 'POST', body: JSON.stringify({ url, name: 'Bad' }),
      });
      expect(status).toBe(400);
      expect(body.error).toMatch(/same website/);
    }
  });

  it('rejects an unknown page type with 400 instead of a database error', async () => {
    const { status } = await req(`/websites/${websiteId}/pages`, {
      method: 'POST', body: JSON.stringify({ url: '/contact', name: 'Contact', type: 'nonsense' }),
    });
    expect(status).toBe(400);
  });

  it('adds a valid page and rejects the same page twice', async () => {
    const first = await req(`/websites/${websiteId}/pages`, {
      method: 'POST', body: JSON.stringify({ url: '/contact?ref=1', name: 'Contact', type: 'contact' }),
    });
    expect(first.status).toBe(201);
    expect(first.body.page.url).toBe('/contact?ref=1');
    const again = await req(`/websites/${websiteId}/pages`, {
      method: 'POST', body: JSON.stringify({ url: 'https://audit.example.com/contact?ref=1', name: 'Contact', type: 'contact' }),
    });
    expect(again.status).toBe(409);
  });
});

describe('Automation rule validation', () => {
  const base = { name: 'Test rule', triggerType: 'issue_detected' };

  it('rejects unknown action types and malformed conditions', async () => {
    const badAction = await req('/automation/rules', { method: 'POST', body: JSON.stringify({ ...base, actions: [{ type: 'rm_rf', config: {} }] }) });
    expect(badAction.status).toBe(400);
    const badCondition = await req('/automation/rules', { method: 'POST', body: JSON.stringify({ ...base, conditions: 'severity=critical' }) });
    expect(badCondition.status).toBe(400);
    const badCooldown = await req('/automation/rules', { method: 'POST', body: JSON.stringify({ ...base, cooldownMinutes: -1 }) });
    expect(badCooldown.status).toBe(400);
  });

  it('rejects an invalid trigger type on update instead of a database error', async () => {
    const created = await req('/automation/rules', { method: 'POST', body: JSON.stringify({ ...base, actions: [{ type: 'log_event', config: {} }] }) });
    expect(created.status).toBe(201);
    const { status } = await req(`/automation/rules/${created.body.rule.id}`, { method: 'PUT', body: JSON.stringify({ triggerType: 'whenever' }) });
    expect(status).toBe(400);
  });

  it('treats a negative limit as 1 instead of returning every row', async () => {
    const { status, body } = await req('/automation/executions?limit=-1');
    expect(status).toBe(200);
    expect(body.executions.length).toBeLessThanOrEqual(1);
  });
});

describe('Monitoring engine', () => {
  async function detect(result: any) {
    const { detectIssues } = await import('../services/issueDetector.js');
    const website = db.prepare('SELECT * FROM websites WHERE id = ?').get(websiteId);
    await detectIssues(result, website);
  }
  function addCheck(type: string, status: string, pageId: string | null = null) {
    db.prepare(`INSERT INTO check_runs (id, website_id, page_id, check_type, started_at, status) VALUES (?, ?, ?, ?, ?, ?)`)
      .run(uuid(), websiteId, pageId, type, toSqlTime(), status);
  }
  const openIssue = (fp: string) => db.prepare(`SELECT * FROM issues WHERE fingerprint = ? AND status != 'resolved'`).get(fp);

  it('resolves an SSL issue from a passing SSL check, not from page checks', async () => {
    await detect({ checkType: 'ssl', status: 'warning', resultData: { daysUntilExpiry: 5 }, errorMessage: 'expires soon' });
    const fp = `ssl_expiring:${websiteId}:main`;
    expect(openIssue(fp)).toBeTruthy();

    // Passing page checks must not resolve it.
    for (let i = 0; i < 3; i++) addCheck('page', 'success');
    addCheck('ssl', 'warning');
    await detect({ checkType: 'ssl', status: 'success', resultData: { daysUntilExpiry: 80 } });
    expect(openIssue(fp)).toBeTruthy();

    addCheck('ssl', 'success');
    await detect({ checkType: 'ssl', status: 'success', resultData: { daysUntilExpiry: 80 } });
    expect(openIssue(fp)).toBeFalsy();
  });

  it('resolves a page issue only from checks of that same page', async () => {
    const pageA = uuid();
    const pageB = uuid();
    for (const [id, url] of [[pageA, '/a'], [pageB, '/b']]) {
      db.prepare(`INSERT INTO monitored_pages (id, website_id, url, display_name) VALUES (?, ?, ?, ?)`).run(id, websiteId, url, url);
    }
    addCheck('page', 'error', pageA);
    await detect({ checkType: 'page', status: 'error', pageId: pageA, errorMessage: 'HTTP 500' });
    const fp = `page_down:${websiteId}:${pageA}`;
    expect(openIssue(fp)).toBeTruthy();

    for (let i = 0; i < 3; i++) addCheck('page', 'success', pageB);
    await detect({ checkType: 'page', status: 'success', pageId: pageA });
    expect(openIssue(fp)).toBeTruthy();

    for (let i = 0; i < 3; i++) addCheck('page', 'success', pageA);
    await detect({ checkType: 'page', status: 'success', pageId: pageA });
    expect(openIssue(fp)).toBeFalsy();
  });

  it('resolves a broken-link issue once the link is re-checked and works', async () => {
    const link = 'https://audit.example.com/old-page';
    await detect({ checkType: 'links', status: 'warning', resultData: { brokenLinks: [{ page: '/', link, status: 404, error: 'HTTP 404' }], checkedLinks: [link] } });
    const fp = `broken_link:${websiteId}:${link}`;
    expect(openIssue(fp)).toBeTruthy();

    await detect({ checkType: 'links', status: 'success', resultData: { brokenLinks: [], checkedLinks: [link] } });
    expect(openIssue(fp)).toBeFalsy();
  });

  it('marks checks left running by a stopped server as failed', async () => {
    const { recoverInterruptedChecks } = await import('../services/scheduler.js');
    addCheck('availability', 'running');
    expect(recoverInterruptedChecks()).toBeGreaterThanOrEqual(1);
    const stillRunning = db.prepare(`SELECT COUNT(*) as c FROM check_runs WHERE status = 'running'`).get().c;
    expect(stillRunning).toBe(0);
  });
});

describe('Automation cooldown', () => {
  it('respects the cooldown regardless of the machine time zone', async () => {
    const { evaluateAutomationRules } = await import('../services/automationEngine.js');
    const ruleId = uuid();
    db.prepare(`INSERT INTO automation_rules (id, workspace_id, name, trigger_type, actions, cooldown_minutes, last_triggered_at)
      VALUES (?, 'ws_dev_default', 'Cooldown test', 'recovery_detected', '[{"type":"log_event","config":{}}]', 60, datetime('now', '-10 minutes'))`).run(ruleId);
    await evaluateAutomationRules('ws_dev_default', 'recovery_detected', { websiteId });
    const count = db.prepare('SELECT trigger_count FROM automation_rules WHERE id = ?').get(ruleId).trigger_count;
    expect(count).toBe(0);
  });
});

// Keep last: it uses up this test server's scan allowance.
describe('Scanner rate limit', () => {
  it('blocks the 6th scan in an hour from the same address', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      const { status } = await req('/scanner', { method: 'POST', body: JSON.stringify({ url: 'http://127.0.0.1' }) });
      statuses.push(status);
    }
    expect(statuses.slice(0, 5).every(s => s === 400)).toBe(true);
    expect(statuses[5]).toBe(429);
  });
});

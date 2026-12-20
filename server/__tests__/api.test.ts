import { describe, it, expect, beforeAll, afterAll } from 'vitest';

const BASE = 'http://localhost:3001/api';

async function req(path: string, options?: RequestInit) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  return { status: res.status, body: await res.json().catch(() => null) };
}

describe('API Integration Tests', () => {
  describe('Health', () => {
    it('returns ok', async () => {
      const { status, body } = await req('/health');
      expect(status).toBe(200);
      expect(body.status).toBe('ok');
    });
  });

  describe('Websites CRUD', () => {
    let websiteId: string;

    it('creates a website', async () => {
      const { status, body } = await req('/websites', {
        method: 'POST',
        body: JSON.stringify({ name: 'Test Site', url: 'https://github.com' }),
      });
      // May fail with duplicate hostname if already exists from earlier test
      if (status === 409) {
        const list = await req('/websites');
        websiteId = list.body.websites[0].id;
        return;
      }
      expect(status).toBe(201);
      expect(body.website.name).toBe('Test Site');
      expect(body.website.id).toBeTruthy();
      websiteId = body.website.id;
    });

    it('lists websites', async () => {
      const { status, body } = await req('/websites');
      expect(status).toBe(200);
      expect(Array.isArray(body.websites)).toBe(true);
      expect(body.websites.length).toBeGreaterThan(0);
    });

    it('gets a website by id', async () => {
      const { status, body } = await req(`/websites/${websiteId}`);
      expect(status).toBe(200);
      expect(body.website.id).toBe(websiteId);
      expect(body.pages).toBeDefined();
    });

    it('rejects duplicate hostname', async () => {
      const { status } = await req('/websites', {
        method: 'POST',
        body: JSON.stringify({ name: 'Dupe', url: 'https://github.com' }),
      });
      expect(status).toBe(409);
    });

    it('rejects private IPs (SSRF)', async () => {
      const { status, body } = await req('/websites', {
        method: 'POST',
        body: JSON.stringify({ name: 'SSRF', url: 'http://127.0.0.1' }),
      });
      expect(status).toBe(400);
      expect(body.error).toMatch(/private|internal/i);
    });

    it('rejects metadata endpoint (SSRF)', async () => {
      const { status, body } = await req('/websites', {
        method: 'POST',
        body: JSON.stringify({ name: 'SSRF', url: 'http://169.254.169.254/latest/meta-data' }),
      });
      expect(status).toBe(400);
    });

    it('triggers a manual check', async () => {
      const { status, body } = await req(`/websites/${websiteId}/check`, { method: 'POST' });
      expect(status).toBe(200);
      expect(body.result).toBeDefined();
      expect(body.result.checkType).toBe('availability');
    });

    it('gets check history', async () => {
      const { status, body } = await req(`/websites/${websiteId}/history?days=7`);
      expect(status).toBe(200);
      expect(Array.isArray(body.checks)).toBe(true);
    });

    it('pauses monitoring', async () => {
      const { status, body } = await req(`/websites/${websiteId}/monitoring/pause`, { method: 'POST' });
      expect(status).toBe(200);
      expect(body.monitoringEnabled).toBe(false);
    });

    it('resumes monitoring', async () => {
      const { status, body } = await req(`/websites/${websiteId}/monitoring/resume`, { method: 'POST' });
      expect(status).toBe(200);
      expect(body.monitoringEnabled).toBe(true);
    });

    it('returns 404 for nonexistent id', async () => {
      const { status } = await req('/websites/nonexistent-id');
      expect(status).toBe(404);
    });
  });

  describe('Dashboard', () => {
    it('returns stats', async () => {
      const { status, body } = await req('/dashboard/stats');
      expect(status).toBe(200);
      expect(typeof body.totalWebsites).toBe('number');
      expect(typeof body.healthyWebsites).toBe('number');
    });

    it('returns uptime history', async () => {
      const { status, body } = await req('/dashboard/uptime-history?days=7');
      expect(status).toBe(200);
      expect(Array.isArray(body.data)).toBe(true);
    });

    it('returns recent activity', async () => {
      const { status, body } = await req('/dashboard/recent-activity');
      expect(status).toBe(200);
      expect(Array.isArray(body.activity)).toBe(true);
    });
  });

  describe('Issues', () => {
    it('lists issues', async () => {
      const { status, body } = await req('/issues');
      expect(status).toBe(200);
      expect(Array.isArray(body.issues)).toBe(true);
    });

    it('filters by severity', async () => {
      const { status, body } = await req('/issues?severity=critical');
      expect(status).toBe(200);
      for (const issue of body.issues) {
        expect(issue.severity).toBe('critical');
      }
    });
  });

  describe('Alerts', () => {
    it('lists alerts with unread count', async () => {
      const { status, body } = await req('/alerts');
      expect(status).toBe(200);
      expect(Array.isArray(body.alerts)).toBe(true);
      expect(typeof body.unreadCount).toBe('number');
    });

    it('marks all as read', async () => {
      const { status, body } = await req('/alerts/mark-all-read', { method: 'POST' });
      expect(status).toBe(200);
      expect(typeof body.updated).toBe('number');
    });
  });

  describe('Scanner', () => {
    it('scans a valid URL', async () => {
      const { status, body } = await req('/scanner', {
        method: 'POST',
        body: JSON.stringify({ url: 'https://github.com' }),
      });
      expect(status).toBe(200);
      expect(body.score).toBeGreaterThanOrEqual(0);
      expect(body.score).toBeLessThanOrEqual(100);
      expect(Array.isArray(body.checks)).toBe(true);
      expect(body.checks.length).toBeGreaterThan(0);
    }, 30000);

    it('rejects SSRF attempts on scanner', async () => {
      const { status } = await req('/scanner', {
        method: 'POST',
        body: JSON.stringify({ url: 'http://127.0.0.1' }),
      });
      expect(status).toBe(400);
    });

    it('rejects missing URL', async () => {
      const { status } = await req('/scanner', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      expect(status).toBe(400);
    });
  });
});

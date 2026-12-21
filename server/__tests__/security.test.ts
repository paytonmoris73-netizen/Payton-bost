import { describe, it, expect } from 'vitest';

const BASE = 'http://localhost:3001/api';

async function req(path: string, options?: RequestInit) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  return { status: res.status, body: await res.json().catch(() => null) };
}

describe('Security: AI Endpoint Authorization', () => {
  it('rejects anomaly status update for non-existent ID', async () => {
    const { status, body } = await req('/ai/anomalies/nonexistent/status', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'acknowledged' }),
    });
    expect(status).toBe(404);
    expect(body.error).toBe('Anomaly not found');
  });

  it('rejects invalid anomaly status values', async () => {
    const { status, body } = await req('/ai/anomalies/test/status', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'hacked' }),
    });
    expect(status).toBe(400);
    expect(body.error).toBe('Invalid status');
  });

  it('rejects prediction status update for non-existent ID', async () => {
    const { status, body } = await req('/ai/predictions/nonexistent/status', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'acknowledged' }),
    });
    expect(status).toBe(404);
    expect(body.error).toBe('Prediction not found');
  });

  it('rejects invalid prediction status values', async () => {
    const { status, body } = await req('/ai/predictions/test/status', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'hacked' }),
    });
    expect(status).toBe(400);
    expect(body.error).toBe('Invalid status');
  });

  it('rejects insight status update for non-existent ID', async () => {
    const { status, body } = await req('/ai/insights/nonexistent/status', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'viewed' }),
    });
    expect(status).toBe(404);
    expect(body.error).toBe('Insight not found');
  });

  it('rejects invalid insight status values', async () => {
    const { status, body } = await req('/ai/insights/test/status', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'hacked' }),
    });
    expect(status).toBe(400);
    expect(body.error).toBe('Invalid status');
  });
});

describe('Security: Automation Endpoint Authorization', () => {
  it('rejects rule update for non-existent ID', async () => {
    const { status, body } = await req('/automation/rules/nonexistent', {
      method: 'PUT',
      body: JSON.stringify({ name: 'hacked' }),
    });
    expect(status).toBe(404);
    expect(body.error).toBe('Rule not found');
  });

  it('rejects rule delete for non-existent ID', async () => {
    const { status, body } = await req('/automation/rules/nonexistent', {
      method: 'DELETE',
    });
    expect(status).toBe(404);
    expect(body.error).toBe('Rule not found');
  });

  it('rejects rule toggle for non-existent ID', async () => {
    const { status, body } = await req('/automation/rules/nonexistent/toggle', {
      method: 'PATCH',
    });
    expect(status).toBe(404);
    expect(body.error).toBe('Rule not found');
  });

  it('can toggle an existing rule', async () => {
    const listRes = await req('/automation/rules');
    expect(listRes.status).toBe(200);
    const rules = listRes.body.rules;
    if (rules.length === 0) return;
    const ruleId = rules[0].id;

    const { status, body } = await req(`/automation/rules/${ruleId}/toggle`, {
      method: 'PATCH',
    });
    expect(status).toBe(200);
    expect(typeof body.enabled).toBe('boolean');
  });
});

describe('Security: Issue Status Update', () => {
  it('rejects invalid status values', async () => {
    const { status, body } = await req('/issues/test-id/status', {
      method: 'PATCH',
      body: JSON.stringify({ status: "'; DROP TABLE issues; --" }),
    });
    expect(status).toBe(400);
    expect(body.error).toMatch(/invalid status/i);
  });

  it('only accepts valid status values', async () => {
    for (const validStatus of ['open', 'investigating', 'resolved']) {
      const { status } = await req('/issues/nonexistent/status', {
        method: 'PATCH',
        body: JSON.stringify({ status: validStatus }),
      });
      // Should not be 400 (bad request) — it should be 404 for a non-existent issue
      expect(status).not.toBe(400);
    }
  });
});

describe('Security: SSRF Protection', () => {
  it('rejects private IP in website creation', async () => {
    const { status } = await req('/websites', {
      method: 'POST',
      body: JSON.stringify({ name: 'SSRF', url: 'http://10.0.0.1' }),
    });
    expect(status).toBe(400);
  });

  it('rejects localhost', async () => {
    const { status } = await req('/websites', {
      method: 'POST',
      body: JSON.stringify({ name: 'SSRF', url: 'http://localhost' }),
    });
    expect(status).toBe(400);
  });

  it('rejects 192.168.x.x', async () => {
    const { status } = await req('/websites', {
      method: 'POST',
      body: JSON.stringify({ name: 'SSRF', url: 'http://192.168.1.1' }),
    });
    expect(status).toBe(400);
  });

  it('rejects cloud metadata endpoint', async () => {
    const { status } = await req('/websites', {
      method: 'POST',
      body: JSON.stringify({ name: 'SSRF', url: 'http://169.254.169.254' }),
    });
    expect(status).toBe(400);
  });

  it('rejects file:// protocol', async () => {
    const { status } = await req('/websites', {
      method: 'POST',
      body: JSON.stringify({ name: 'SSRF', url: 'file:///etc/passwd' }),
    });
    expect(status).toBe(400);
  });

  it('rejects scanner SSRF with private IP', async () => {
    const { status } = await req('/scanner', {
      method: 'POST',
      body: JSON.stringify({ url: 'http://192.168.0.1' }),
    });
    expect(status).toBe(400);
  });
});

describe('AI Endpoints: Read Operations', () => {
  it('returns protection summary', async () => {
    const { status, body } = await req('/ai/protection-summary');
    expect(status).toBe(200);
    expect(typeof body.activeAnomalies).toBe('number');
    expect(typeof body.activePredictions).toBe('number');
  });

  it('returns anomalies list', async () => {
    const { status, body } = await req('/ai/anomalies');
    expect(status).toBe(200);
    expect(Array.isArray(body.anomalies)).toBe(true);
  });

  it('returns predictions list', async () => {
    const { status, body } = await req('/ai/predictions');
    expect(status).toBe(200);
    expect(Array.isArray(body.predictions)).toBe(true);
  });

  it('returns insights list', async () => {
    const { status, body } = await req('/ai/insights');
    expect(status).toBe(200);
    expect(Array.isArray(body.insights)).toBe(true);
  });

  it('returns health score for a website (or empty)', async () => {
    const listRes = await req('/websites');
    if (listRes.body.websites?.length > 0) {
      const { status, body } = await req(`/ai/health-scores/${listRes.body.websites[0].id}`);
      expect(status).toBe(200);
    }
  });
});

describe('Automation Endpoints: Read Operations', () => {
  it('returns rules list with default rules created', async () => {
    const { status, body } = await req('/automation/rules');
    expect(status).toBe(200);
    expect(Array.isArray(body.rules)).toBe(true);
    expect(body.rules.length).toBeGreaterThanOrEqual(4);
  });

  it('rules have expected structure', async () => {
    const { body } = await req('/automation/rules');
    const rules = body.rules;
    if (rules.length === 0) return;

    const rule = rules[0];
    expect(rule.id).toBeTruthy();
    expect(rule.name).toBeTruthy();
    expect(typeof rule.enabled).toBe('boolean');
    expect(rule.triggerType).toBeTruthy();
  });

  it('returns execution history', async () => {
    const { status, body } = await req('/automation/executions');
    expect(status).toBe(200);
    expect(Array.isArray(body.executions)).toBe(true);
  });
});

import { describe, it, expect } from 'vitest';
import { validateUrl, normalizeHostname } from '../services/urlValidator.js';

describe('URL Validator — SSRF Protection', () => {
  describe('valid URLs', () => {
    it('accepts https URLs', async () => {
      const r = await validateUrl('https://example.com');
      if (r.error === 'Could not resolve hostname via DNS') return; // sandbox DNS
      expect(r.valid).toBe(true);
    });

    it('auto-prepends https to bare hostnames', async () => {
      const r = await validateUrl('example.com');
      if (r.error === 'Could not resolve hostname via DNS') return;
      expect(r.valid).toBe(true);
      expect(r.normalizedUrl).toContain('https://');
    });
  });

  describe('protocol restrictions', () => {
    it('rejects ftp', async () => {
      const r = await validateUrl('ftp://example.com');
      expect(r.valid).toBe(false);
    });

    it('rejects javascript', async () => {
      const r = await validateUrl('javascript:alert(1)');
      expect(r.valid).toBe(false);
    });

    it('rejects file', async () => {
      const r = await validateUrl('file:///etc/passwd');
      expect(r.valid).toBe(false);
    });
  });

  describe('private IP blocking', () => {
    it('rejects 127.0.0.1', async () => {
      const r = await validateUrl('http://127.0.0.1');
      expect(r.valid).toBe(false);
      expect(r.error).toMatch(/private|internal/i);
    });

    it('rejects 10.x.x.x', async () => {
      const r = await validateUrl('http://10.0.0.1');
      expect(r.valid).toBe(false);
    });

    it('rejects 172.16.x.x', async () => {
      const r = await validateUrl('http://172.16.0.1');
      expect(r.valid).toBe(false);
    });

    it('rejects 192.168.x.x', async () => {
      const r = await validateUrl('http://192.168.1.1');
      expect(r.valid).toBe(false);
    });

    it('rejects 169.254.x.x (link-local)', async () => {
      const r = await validateUrl('http://169.254.169.254');
      expect(r.valid).toBe(false);
    });

    it('rejects 0.0.0.0', async () => {
      const r = await validateUrl('http://0.0.0.0');
      expect(r.valid).toBe(false);
    });
  });

  describe('hostname blocking', () => {
    it('rejects localhost', async () => {
      const r = await validateUrl('http://localhost');
      expect(r.valid).toBe(false);
    });

    it('rejects metadata.google.internal (cloud SSRF)', async () => {
      const r = await validateUrl('http://metadata.google.internal');
      expect(r.valid).toBe(false);
    });

    it('rejects .local domains', async () => {
      const r = await validateUrl('http://myserver.local');
      expect(r.valid).toBe(false);
    });

    it('rejects .internal domains', async () => {
      const r = await validateUrl('http://backend.internal');
      expect(r.valid).toBe(false);
    });

    it('rejects .localhost domains', async () => {
      const r = await validateUrl('http://evil.localhost');
      expect(r.valid).toBe(false);
    });
  });

  describe('credential blocking', () => {
    it('rejects URLs with username', async () => {
      const r = await validateUrl('http://admin@example.com');
      expect(r.valid).toBe(false);
      expect(r.error).toMatch(/credential/i);
    });

    it('rejects URLs with username and password', async () => {
      const r = await validateUrl('http://admin:pass@example.com');
      expect(r.valid).toBe(false);
    });
  });

  describe('port restrictions', () => {
    it('rejects non-standard ports', async () => {
      const r = await validateUrl('http://example.com:22');
      expect(r.valid).toBe(false);
      expect(r.error).toMatch(/port/i);
    });

    it('rejects port 6379 (Redis)', async () => {
      const r = await validateUrl('http://example.com:6379');
      expect(r.valid).toBe(false);
    });

    it('allows port 8080', async () => {
      const r = await validateUrl('http://example.com:8080');
      if (r.error === 'Could not resolve hostname via DNS') return;
      expect(r.valid).toBe(true);
    });

    it('allows port 8443', async () => {
      const r = await validateUrl('https://example.com:8443');
      if (r.error === 'Could not resolve hostname via DNS') return;
      expect(r.valid).toBe(true);
    });
  });

  describe('malformed URLs', () => {
    it('rejects empty string', async () => {
      const r = await validateUrl('');
      expect(r.valid).toBe(false);
    });

    it('rejects garbage', async () => {
      const r = await validateUrl('not a url at all');
      expect(r.valid).toBe(false);
    });
  });
});

describe('normalizeHostname', () => {
  it('strips www prefix', () => {
    expect(normalizeHostname('https://www.example.com')).toBe('example.com');
  });

  it('lowercases hostname', () => {
    expect(normalizeHostname('https://EXAMPLE.COM')).toBe('example.com');
  });

  it('handles bare hostname', () => {
    expect(normalizeHostname('example.com')).toBe('example.com');
  });

  it('returns empty for invalid input', () => {
    expect(normalizeHostname('')).toBe('');
  });
});

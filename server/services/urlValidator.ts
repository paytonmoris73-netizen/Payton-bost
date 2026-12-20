import { lookup } from 'dns/promises';
import { URL } from 'url';

const ALLOWED_PORTS = new Set([80, 443, 8080, 8443]);
const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);

const PRIVATE_RANGES_V4 = [
  { start: ip4ToNum('10.0.0.0'), end: ip4ToNum('10.255.255.255') },
  { start: ip4ToNum('172.16.0.0'), end: ip4ToNum('172.31.255.255') },
  { start: ip4ToNum('192.168.0.0'), end: ip4ToNum('192.168.255.255') },
  { start: ip4ToNum('127.0.0.0'), end: ip4ToNum('127.255.255.255') },
  { start: ip4ToNum('169.254.0.0'), end: ip4ToNum('169.254.255.255') },
  { start: ip4ToNum('0.0.0.0'), end: ip4ToNum('0.255.255.255') },
  { start: ip4ToNum('100.64.0.0'), end: ip4ToNum('100.127.255.255') },
  { start: ip4ToNum('192.0.0.0'), end: ip4ToNum('192.0.0.255') },
  { start: ip4ToNum('198.18.0.0'), end: ip4ToNum('198.19.255.255') },
  { start: ip4ToNum('224.0.0.0'), end: ip4ToNum('255.255.255.255') },
];

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'metadata.google.internal',
  'metadata.google',
  'instance-data',
]);

function ip4ToNum(ip: string): number {
  const parts = ip.split('.').map(Number);
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

function isPrivateIpV4(ip: string): boolean {
  const num = ip4ToNum(ip);
  return PRIVATE_RANGES_V4.some(r => num >= r.start && num <= r.end);
}

function isPrivateIpV6(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower === '::1' || lower === '::') return true;
  if (lower.startsWith('fe80:')) return true;
  if (lower.startsWith('fc') || lower.startsWith('fd')) return true;
  if (lower.startsWith('::ffff:')) {
    const v4 = lower.slice(7);
    if (/^\d+\.\d+\.\d+\.\d+$/.test(v4)) return isPrivateIpV4(v4);
  }
  return false;
}

export interface UrlValidationResult {
  valid: boolean;
  error?: string;
  normalizedUrl?: string;
  hostname?: string;
  resolvedIp?: string;
}

export async function validateUrl(rawUrl: string): Promise<UrlValidationResult> {
  let parsed: URL;
  try {
    if (!/^https?:\/\//i.test(rawUrl)) {
      rawUrl = 'https://' + rawUrl;
    }
    parsed = new URL(rawUrl);
  } catch {
    return { valid: false, error: 'Invalid URL format' };
  }

  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
    return { valid: false, error: `Protocol ${parsed.protocol} not allowed. Use http: or https:` };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, error: 'URLs with credentials are not allowed' };
  }

  const hostname = parsed.hostname.toLowerCase();

  if (BLOCKED_HOSTNAMES.has(hostname)) {
    return { valid: false, error: 'This hostname is not allowed' };
  }

  if (/^\d+\.\d+\.\d+\.\d+$/.test(hostname)) {
    if (isPrivateIpV4(hostname)) {
      return { valid: false, error: 'Private/internal IP addresses are not allowed' };
    }
  }

  if (hostname.includes(':') || hostname === '[::1]') {
    if (isPrivateIpV6(hostname.replace(/^\[|\]$/g, ''))) {
      return { valid: false, error: 'Private/internal IPv6 addresses are not allowed' };
    }
  }

  if (hostname.endsWith('.local') || hostname.endsWith('.internal') || hostname.endsWith('.localhost')) {
    return { valid: false, error: 'Internal hostnames are not allowed' };
  }

  const port = parsed.port ? parseInt(parsed.port, 10) : (parsed.protocol === 'https:' ? 443 : 80);
  if (!ALLOWED_PORTS.has(port)) {
    return { valid: false, error: `Port ${port} is not allowed. Permitted: ${[...ALLOWED_PORTS].join(', ')}` };
  }

  let resolvedIp: string;
  try {
    const result = await lookup(hostname);
    resolvedIp = result.address;

    if (result.family === 4 && isPrivateIpV4(resolvedIp)) {
      return { valid: false, error: 'URL resolves to a private/internal IP address' };
    }
    if (result.family === 6 && isPrivateIpV6(resolvedIp)) {
      return { valid: false, error: 'URL resolves to a private/internal IPv6 address' };
    }
  } catch {
    return { valid: false, error: 'Could not resolve hostname via DNS' };
  }

  const normalizedUrl = `${parsed.protocol}//${parsed.hostname}${parsed.port ? ':' + parsed.port : ''}${parsed.pathname}`.replace(/\/+$/, '') || parsed.origin;

  return {
    valid: true,
    normalizedUrl,
    hostname,
    resolvedIp,
  };
}

export async function validateRedirectUrl(url: string, originalHostname: string): Promise<UrlValidationResult> {
  const result = await validateUrl(url);
  if (!result.valid) return result;
  return result;
}

export function normalizeHostname(url: string): string {
  try {
    return new URL(url.startsWith('http') ? url : 'https://' + url).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
}

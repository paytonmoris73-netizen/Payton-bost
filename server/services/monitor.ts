import { v4 as uuid } from 'uuid';
import { getDb } from '../db/schema.js';
import { validateUrl, validateRedirectUrl } from './urlValidator.js';
import { detectIssues } from './issueDetector.js';
import tls from 'tls';
import { URL } from 'url';
import { toSqlTime } from '../lib/time.js';

const REQUEST_TIMEOUT_MS = 15000;
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const MAX_REDIRECTS = 5;
const MAX_LINKS_PER_SCAN = 25;

/**
 * Reads at most `maxBytes` of a response body and then stops the download,
 * instead of buffering the whole response before truncating it.
 */
export async function readBodyLimited(resp: Response, maxBytes = MAX_RESPONSE_BYTES): Promise<string> {
  if (!resp.body) return '';
  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let received = 0;
  let text = '';
  try {
    while (received < maxBytes) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = value.byteLength + received > maxBytes ? value.subarray(0, maxBytes - received) : value;
      received += chunk.byteLength;
      text += decoder.decode(chunk, { stream: true });
    }
    text += decoder.decode();
  } finally {
    reader.cancel().catch(() => {});
  }
  return text;
}

/**
 * Fetches a URL without following redirects automatically. Each redirect
 * target is checked with the SSRF validator before it is requested, so a
 * public site can't bounce a check to an internal address.
 */
export async function fetchWithSafeRedirects(url: string, init: RequestInit, maxRedirects = MAX_REDIRECTS): Promise<Response> {
  let current = url;
  let resp = await fetch(current, { ...init, redirect: 'manual' });
  let count = 0;
  while (resp.status >= 300 && resp.status < 400 && count < maxRedirects) {
    const location = resp.headers.get('location');
    if (!location) break;
    const next = new URL(location, current).toString();
    const check = await validateRedirectUrl(next, new URL(current).hostname);
    if (!check.valid) break;
    resp.body?.cancel().catch(() => {});
    current = next;
    resp = await fetch(current, { ...init, redirect: 'manual' });
    count++;
  }
  return resp;
}

export interface CheckResult {
  id: string;
  websiteId: string;
  pageId: string | null;
  checkType: 'availability' | 'page' | 'ssl' | 'links';
  status: 'success' | 'warning' | 'error';
  httpStatus: number | null;
  responseTimeMs: number | null;
  errorMessage: string | null;
  resultData: Record<string, unknown> | null;
}

export async function runAvailabilityCheck(websiteId: string): Promise<CheckResult> {
  const db = getDb();
  const website = db.prepare('SELECT * FROM websites WHERE id = ?').get(websiteId) as any;
  if (!website) throw new Error(`Website ${websiteId} not found`);

  const checkId = uuid();
  const startedAt = toSqlTime();

  db.prepare(`INSERT INTO check_runs (id, website_id, check_type, started_at, status) VALUES (?, ?, 'availability', ?, 'running')`)
    .run(checkId, websiteId, startedAt);

  let result: CheckResult;
  try {
    const validation = await validateUrl(website.url);
    if (!validation.valid) {
      result = { id: checkId, websiteId, pageId: null, checkType: 'availability', status: 'error', httpStatus: null, responseTimeMs: null, errorMessage: `URL validation failed: ${validation.error}`, resultData: null };
    } else {
      result = await performHttpCheck(checkId, websiteId, null, website.url, 'availability');
    }
  } catch (err: any) {
    result = { id: checkId, websiteId, pageId: null, checkType: 'availability', status: 'error', httpStatus: null, responseTimeMs: null, errorMessage: err.message || 'Unknown error', resultData: null };
  }

  const completedAt = toSqlTime();
  db.prepare(`UPDATE check_runs SET completed_at = ?, status = ?, http_status = ?, response_time_ms = ?, error_message = ?, result_data = ? WHERE id = ?`)
    .run(completedAt, result.status, result.httpStatus, result.responseTimeMs, result.errorMessage, result.resultData ? JSON.stringify(result.resultData) : null, checkId);

  db.prepare(`UPDATE websites SET last_checked_at = ?, next_check_at = datetime('now', '+' || check_interval_seconds || ' seconds'), updated_at = datetime('now') WHERE id = ?`)
    .run(completedAt, websiteId);

  await detectIssues(result, website);
  await updateWebsiteHealth(websiteId);

  return result;
}

export async function runPageCheck(websiteId: string, pageId: string): Promise<CheckResult> {
  const db = getDb();
  const page = db.prepare('SELECT mp.*, w.url as website_url FROM monitored_pages mp JOIN websites w ON w.id = mp.website_id WHERE mp.id = ? AND mp.website_id = ?').get(pageId, websiteId) as any;
  if (!page) throw new Error(`Page ${pageId} not found`);

  const checkId = uuid();
  const startedAt = toSqlTime();
  const fullUrl = new URL(page.url, page.website_url).href;

  db.prepare(`INSERT INTO check_runs (id, website_id, page_id, check_type, started_at, status) VALUES (?, ?, ?, 'page', ?, 'running')`)
    .run(checkId, websiteId, pageId, startedAt);

  let result: CheckResult;
  try {
    const validation = await validateUrl(fullUrl);
    if (!validation.valid) {
      result = { id: checkId, websiteId, pageId, checkType: 'page', status: 'error', httpStatus: null, responseTimeMs: null, errorMessage: `URL validation failed: ${validation.error}`, resultData: null };
    } else {
      result = await performHttpCheck(checkId, websiteId, pageId, fullUrl, 'page');
    }
  } catch (err: any) {
    result = { id: checkId, websiteId, pageId, checkType: 'page', status: 'error', httpStatus: null, responseTimeMs: null, errorMessage: err.message || 'Unknown error', resultData: null };
  }

  const completedAt = toSqlTime();
  db.prepare(`UPDATE check_runs SET completed_at = ?, status = ?, http_status = ?, response_time_ms = ?, error_message = ?, result_data = ? WHERE id = ?`)
    .run(completedAt, result.status, result.httpStatus, result.responseTimeMs, result.errorMessage, result.resultData ? JSON.stringify(result.resultData) : null, checkId);

  const pageStatus = result.status === 'success' ? 'ok' : result.status === 'warning' ? 'warning' : 'error';
  db.prepare(`UPDATE monitored_pages SET last_checked_at = ?, last_status = ? WHERE id = ?`).run(completedAt, pageStatus, pageId);

  return result;
}

async function performHttpCheck(
  checkId: string, websiteId: string, pageId: string | null, url: string, checkType: 'availability' | 'page'
): Promise<CheckResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const start = performance.now();
  try {
    let resp = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      redirect: 'manual',
      headers: {
        'User-Agent': 'LeadGuard-Monitor/1.0 (Website Health Check)',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    });

    let redirectCount = 0;
    while (resp.status >= 300 && resp.status < 400 && redirectCount < MAX_REDIRECTS) {
      const location = resp.headers.get('location');
      if (!location) break;
      const redirectUrl = new URL(location, url).toString();
      const redirectValidation = await validateRedirectUrl(redirectUrl, new URL(url).hostname);
      if (!redirectValidation.valid) break;
      resp = await fetch(redirectUrl, {
        method: 'GET',
        signal: controller.signal,
        redirect: 'manual',
        headers: {
          'User-Agent': 'LeadGuard-Monitor/1.0 (Website Health Check)',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
      });
      redirectCount++;
    }

    const responseTimeMs = Math.round(performance.now() - start);
    const httpStatus = resp.status;

    const body = await readBodyLimited(resp);
    const contentLength = parseInt(resp.headers.get('content-length') || '0', 10);

    let status: 'success' | 'warning' | 'error';
    let errorMessage: string | null = null;

    if (httpStatus >= 200 && httpStatus < 400) {
      status = responseTimeMs > 5000 ? 'warning' : 'success';
      if (status === 'warning') errorMessage = `Slow response: ${responseTimeMs}ms`;
    } else if (httpStatus === 401 || httpStatus === 403) {
      status = 'warning';
      errorMessage = `Access restricted (HTTP ${httpStatus}). Page may require authentication.`;
    } else if (httpStatus === 429) {
      status = 'warning';
      errorMessage = `Rate limited (HTTP 429). The site may be throttling requests.`;
    } else if (httpStatus >= 500) {
      status = 'error';
      errorMessage = `Server error: HTTP ${httpStatus}`;
    } else {
      status = 'error';
      errorMessage = `HTTP ${httpStatus}`;
    }

    return {
      id: checkId, websiteId, pageId, checkType, status, httpStatus, responseTimeMs, errorMessage,
      resultData: { contentLength, redirected: resp.redirected, finalUrl: resp.url },
    };
  } catch (err: any) {
    const responseTimeMs = Math.round(performance.now() - start);
    let errorMessage: string;

    if (err.name === 'AbortError') {
      errorMessage = `Request timed out after ${REQUEST_TIMEOUT_MS}ms`;
    } else if (err.cause?.code === 'ENOTFOUND') {
      errorMessage = `DNS resolution failed for the hostname`;
    } else if (err.cause?.code === 'ECONNREFUSED') {
      errorMessage = `Connection refused by the server`;
    } else if (err.cause?.code === 'ECONNRESET') {
      errorMessage = `Connection was reset by the server`;
    } else if (err.cause?.code === 'CERT_HAS_EXPIRED' || err.message?.includes('certificate')) {
      errorMessage = `TLS/SSL certificate error: ${err.message}`;
    } else {
      errorMessage = err.message || 'Connection failed';
    }

    return {
      id: checkId, websiteId, pageId, checkType, status: 'error', httpStatus: null, responseTimeMs, errorMessage,
      resultData: { errorCode: err.cause?.code || err.code || 'UNKNOWN' },
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function checkSsl(websiteId: string): Promise<CheckResult> {
  const db = getDb();
  const website = db.prepare('SELECT * FROM websites WHERE id = ?').get(websiteId) as any;
  if (!website) throw new Error(`Website ${websiteId} not found`);

  const checkId = uuid();
  const startedAt = toSqlTime();
  db.prepare(`INSERT INTO check_runs (id, website_id, check_type, started_at, status) VALUES (?, ?, 'ssl', ?, 'running')`)
    .run(checkId, websiteId, startedAt);

  try {
    const parsed = new URL(website.url);
    if (parsed.protocol !== 'https:') {
      const result: CheckResult = { id: checkId, websiteId, pageId: null, checkType: 'ssl', status: 'warning', httpStatus: null, responseTimeMs: null, errorMessage: 'Website does not use HTTPS', resultData: { protocol: 'http' } };
      db.prepare(`UPDATE check_runs SET completed_at = datetime('now'), status = ?, error_message = ?, result_data = ? WHERE id = ?`)
        .run(result.status, result.errorMessage, JSON.stringify(result.resultData), checkId);
      return result;
    }

    const sslValidation = await validateUrl(website.url);
    if (!sslValidation.valid) throw new Error(sslValidation.error || 'URL validation failed');
    const certInfo = await getSslCertInfo(parsed.hostname, parseInt(parsed.port || '443', 10));
    const now = Date.now();
    const expiresAt = certInfo.validTo ? new Date(certInfo.validTo).getTime() : 0;
    const daysUntilExpiry = Math.floor((expiresAt - now) / (1000 * 60 * 60 * 24));

    let status: 'success' | 'warning' | 'error' = 'success';
    let errorMessage: string | null = null;

    if (daysUntilExpiry <= 0) {
      status = 'error';
      errorMessage = 'SSL certificate has expired';
    } else if (daysUntilExpiry <= 14) {
      status = 'warning';
      errorMessage = `SSL certificate expires in ${daysUntilExpiry} days`;
    }

    const result: CheckResult = {
      id: checkId, websiteId, pageId: null, checkType: 'ssl', status, httpStatus: null, responseTimeMs: null, errorMessage,
      resultData: { issuer: certInfo.issuer, subject: certInfo.subject, validFrom: certInfo.validFrom, validTo: certInfo.validTo, daysUntilExpiry },
    };

    db.prepare(`UPDATE check_runs SET completed_at = datetime('now'), status = ?, error_message = ?, result_data = ? WHERE id = ?`)
      .run(result.status, result.errorMessage, JSON.stringify(result.resultData), checkId);

    await detectIssues(result, website);
    return result;
  } catch (err: any) {
    const result: CheckResult = {
      id: checkId, websiteId, pageId: null, checkType: 'ssl', status: 'error', httpStatus: null, responseTimeMs: null,
      errorMessage: `SSL check failed: ${err.message}`,
      resultData: null,
    };
    db.prepare(`UPDATE check_runs SET completed_at = datetime('now'), status = ?, error_message = ? WHERE id = ?`)
      .run(result.status, result.errorMessage, checkId);
    return result;
  }
}

function getSslCertInfo(hostname: string, port: number): Promise<{ issuer: string; subject: string; validFrom: string; validTo: string }> {
  return new Promise((resolve, reject) => {
    const socket = tls.connect({ host: hostname, port, servername: hostname, timeout: 10000, rejectUnauthorized: false }, () => {
      const cert = socket.getPeerCertificate();
      socket.end();
      if (!cert || !cert.valid_from) {
        reject(new Error('No certificate information available'));
        return;
      }
      resolve({
        issuer: typeof cert.issuer === 'object' ? (cert.issuer as any).O || JSON.stringify(cert.issuer) : String(cert.issuer),
        subject: typeof cert.subject === 'object' ? (cert.subject as any).CN || JSON.stringify(cert.subject) : String(cert.subject),
        validFrom: cert.valid_from,
        validTo: cert.valid_to,
      });
    });
    socket.on('error', reject);
    socket.on('timeout', () => { socket.destroy(); reject(new Error('TLS connection timed out')); });
  });
}

export async function checkLinks(websiteId: string): Promise<CheckResult> {
  const db = getDb();
  const website = db.prepare('SELECT * FROM websites WHERE id = ?').get(websiteId) as any;
  if (!website) throw new Error(`Website ${websiteId} not found`);

  const checkId = uuid();
  const startedAt = toSqlTime();
  db.prepare(`INSERT INTO check_runs (id, website_id, check_type, started_at, status) VALUES (?, ?, 'links', ?, 'running')`)
    .run(checkId, websiteId, startedAt);

  try {
    const pages = db.prepare('SELECT * FROM monitored_pages WHERE website_id = ? AND monitoring_enabled = 1').all(websiteId) as any[];
    const baseUrl = new URL(website.url);
    const checked = new Set<string>();
    const brokenLinks: { page: string; link: string; status: number | null; error: string }[] = [];
    const checkedLinks: string[] = [];

    for (const page of pages.slice(0, 5)) {
      let pageUrl: string;
      try { pageUrl = new URL(page.url, website.url).href; } catch { continue; }
      if (checked.has(pageUrl)) continue;
      checked.add(pageUrl);

      // Pages must stay on the website's own host and pass the SSRF checks.
      if (new URL(pageUrl).hostname !== baseUrl.hostname) continue;
      const pageValidation = await validateUrl(pageUrl);
      if (!pageValidation.valid) continue;

      try {
        const resp = await fetchWithSafeRedirects(pageUrl, {
          headers: { 'User-Agent': 'LeadGuard-LinkChecker/1.0' },
          signal: AbortSignal.timeout(10000),
        });
        if (!resp.ok) continue;

        const html = await readBodyLimited(resp);
        const linkMatches = html.matchAll(/href=["']([^"']+)["']/gi);

        let linkCount = 0;
        for (const match of linkMatches) {
          if (linkCount >= MAX_LINKS_PER_SCAN) break;
          const href = match[1];
          if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) continue;

          let linkUrl: URL;
          try { linkUrl = new URL(href, pageUrl); } catch { continue; }
          if (linkUrl.hostname !== baseUrl.hostname) continue;
          const linkHref = linkUrl.href;
          if (checked.has(linkHref)) continue;
          checked.add(linkHref);
          checkedLinks.push(linkHref);
          linkCount++;

          try {
            const linkResp = await fetchWithSafeRedirects(linkHref, {
              method: 'HEAD',
              headers: { 'User-Agent': 'LeadGuard-LinkChecker/1.0' },
              signal: AbortSignal.timeout(8000),
            });
            if (linkResp.status >= 400) {
              brokenLinks.push({ page: pageUrl, link: linkHref, status: linkResp.status, error: `HTTP ${linkResp.status}` });
            }
          } catch (err: any) {
            brokenLinks.push({ page: pageUrl, link: linkHref, status: null, error: err.message || 'Failed' });
          }
        }
      } catch { /* skip page */ }
    }

    const status = brokenLinks.length > 0 ? 'warning' : 'success';
    const result: CheckResult = {
      id: checkId, websiteId, pageId: null, checkType: 'links', status, httpStatus: null, responseTimeMs: null,
      errorMessage: brokenLinks.length > 0 ? `Found ${brokenLinks.length} broken link(s)` : null,
      resultData: { brokenLinks, checkedLinks, checkedCount: checked.size },
    };

    db.prepare(`UPDATE check_runs SET completed_at = datetime('now'), status = ?, error_message = ?, result_data = ? WHERE id = ?`)
      .run(result.status, result.errorMessage, JSON.stringify(result.resultData), checkId);

    await detectIssues(result, website);
    return result;
  } catch (err: any) {
    db.prepare(`UPDATE check_runs SET completed_at = datetime('now'), status = 'error', error_message = ? WHERE id = ?`)
      .run(err.message, checkId);
    return { id: checkId, websiteId, pageId: null, checkType: 'links', status: 'error', httpStatus: null, responseTimeMs: null, errorMessage: err.message, resultData: null };
  }
}

async function updateWebsiteHealth(websiteId: string): Promise<void> {
  const db = getDb();
  const recentChecks = db.prepare(
    `SELECT status FROM check_runs WHERE website_id = ? AND check_type = 'availability' ORDER BY started_at DESC LIMIT 5`
  ).all(websiteId) as any[];

  if (recentChecks.length === 0) return;

  const errorCount = recentChecks.filter(c => c.status === 'error').length;
  const warningCount = recentChecks.filter(c => c.status === 'warning').length;

  let health: string;
  if (errorCount >= 3) health = 'critical';
  else if (errorCount >= 1) health = 'warning';
  else if (warningCount >= 2) health = 'warning';
  else health = 'healthy';

  db.prepare(`UPDATE websites SET health = ?, updated_at = datetime('now') WHERE id = ?`).run(health, websiteId);
}

export async function runPublicScan(url: string): Promise<{
  overallStatus: 'healthy' | 'warning' | 'critical';
  score: number;
  checks: { category: string; name: string; status: 'pass' | 'warning' | 'fail'; detail: string }[];
  scannedAt: string;
}> {
  const validation = await validateUrl(url);
  if (!validation.valid) {
    throw new Error(validation.error || 'Invalid URL');
  }

  const checks: { category: string; name: string; status: 'pass' | 'warning' | 'fail'; detail: string }[] = [];
  const normalizedUrl = validation.normalizedUrl!;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const start = performance.now();

  try {
    let resp = await fetch(normalizedUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'LeadGuard-Scanner/1.0 (Free Website Scan)', Accept: 'text/html,*/*' },
      redirect: 'manual',
    });
    let scanRedirects = 0;
    while (resp.status >= 300 && resp.status < 400 && scanRedirects < MAX_REDIRECTS) {
      const loc = resp.headers.get('location');
      if (!loc) break;
      const rUrl = new URL(loc, normalizedUrl).toString();
      const rv = await validateRedirectUrl(rUrl, new URL(normalizedUrl).hostname);
      if (!rv.valid) break;
      resp = await fetch(rUrl, {
        signal: controller.signal,
        headers: { 'User-Agent': 'LeadGuard-Scanner/1.0 (Free Website Scan)', Accept: 'text/html,*/*' },
        redirect: 'manual',
      });
      scanRedirects++;
    }
    const responseTime = Math.round(performance.now() - start);
    const body = await readBodyLimited(resp);

    checks.push({
      category: 'Availability', name: 'Website Reachable',
      status: resp.ok ? 'pass' : 'fail',
      detail: resp.ok ? `Site responded with HTTP ${resp.status}` : `Site returned HTTP ${resp.status}`,
    });

    checks.push({
      category: 'Performance', name: 'Response Time',
      status: responseTime < 2000 ? 'pass' : responseTime < 5000 ? 'warning' : 'fail',
      detail: `${responseTime}ms response time`,
    });

    checks.push({
      category: 'Security', name: 'HTTPS',
      status: normalizedUrl.startsWith('https:') ? 'pass' : 'fail',
      detail: normalizedUrl.startsWith('https:') ? 'Site uses HTTPS' : 'Site does not use HTTPS',
    });

    if (normalizedUrl.startsWith('https:')) {
      try {
        const parsed = new URL(normalizedUrl);
        const certInfo = await getSslCertInfo(parsed.hostname, parseInt(parsed.port || '443', 10));
        const daysLeft = Math.floor((new Date(certInfo.validTo).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
        checks.push({
          category: 'Security', name: 'SSL Certificate',
          status: daysLeft > 14 ? 'pass' : daysLeft > 0 ? 'warning' : 'fail',
          detail: daysLeft > 0 ? `Certificate valid for ${daysLeft} more days` : 'Certificate has expired',
        });
      } catch {
        checks.push({ category: 'Security', name: 'SSL Certificate', status: 'warning', detail: 'Could not inspect SSL certificate' });
      }
    }

    const hasContactLink = /href=["'][^"']*(contact|about|reach|get-in-touch)[^"']*["']/i.test(body);
    checks.push({
      category: 'Business', name: 'Contact Page Link',
      status: hasContactLink ? 'pass' : 'warning',
      detail: hasContactLink ? 'Found a link to a contact page' : 'No obvious contact page link detected',
    });

    const baseUrl = new URL(normalizedUrl);
    const internalLinks = new Set<string>();
    const linkMatches = body.matchAll(/href=["']([^"'#]+)["']/gi);
    for (const m of linkMatches) {
      try {
        const lu = new URL(m[1], normalizedUrl);
        if (lu.hostname === baseUrl.hostname && !lu.href.includes('mailto:')) internalLinks.add(lu.href);
      } catch {}
    }

    let brokenCount = 0;
    const linksToCheck = [...internalLinks].slice(0, 10);
    for (const link of linksToCheck) {
      try {
        const v = await validateUrl(link);
        if (!v.valid) continue;
        const lr = await fetchWithSafeRedirects(link, { method: 'HEAD', signal: AbortSignal.timeout(6000), headers: { 'User-Agent': 'LeadGuard-Scanner/1.0' } });
        if (lr.status >= 400) brokenCount++;
      } catch { brokenCount++; }
    }

    checks.push({
      category: 'Links', name: 'Internal Links',
      status: brokenCount === 0 ? 'pass' : 'warning',
      detail: brokenCount === 0 ? `Checked ${linksToCheck.length} internal links — all working` : `${brokenCount} of ${linksToCheck.length} checked links returned errors`,
    });

    const hasTitle = /<title[^>]*>[^<]+<\/title>/i.test(body);
    const hasMetaDesc = /<meta[^>]*name=["']description["'][^>]*>/i.test(body);
    checks.push({
      category: 'SEO', name: 'Basic SEO',
      status: hasTitle && hasMetaDesc ? 'pass' : hasTitle ? 'warning' : 'fail',
      detail: hasTitle && hasMetaDesc ? 'Has title and meta description' : hasTitle ? 'Has title but no meta description' : 'Missing page title',
    });

    const passCount = checks.filter(c => c.status === 'pass').length;
    const score = Math.round((passCount / checks.length) * 100);
    const failCount = checks.filter(c => c.status === 'fail').length;
    const overallStatus = failCount >= 2 ? 'critical' : failCount >= 1 || checks.filter(c => c.status === 'warning').length >= 3 ? 'warning' : 'healthy';

    return { overallStatus, score, checks, scannedAt: new Date().toISOString() };
  } catch (err: any) {
    checks.push({ category: 'Availability', name: 'Website Reachable', status: 'fail', detail: err.message || 'Could not reach the website' });
    return { overallStatus: 'critical', score: 0, checks, scannedAt: new Date().toISOString() };
  } finally {
    clearTimeout(timeout);
  }
}

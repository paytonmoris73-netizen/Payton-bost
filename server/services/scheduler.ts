import { getDb } from '../db/schema.js';
import { runAvailabilityCheck, runPageCheck, checkSsl, checkLinks } from './monitor.js';
import { runProtectionAnalysis } from './protectionService.js';
import { hoursSince } from '../lib/time.js';

const MAX_CONCURRENT_CHECKS = 5;
const POLL_INTERVAL_MS = 10000;
const SSL_CHECK_INTERVAL_HOURS = 24;
const LINK_CHECK_INTERVAL_HOURS = 12;

let running = false;
let pollTimer: ReturnType<typeof setInterval> | null = null;
let activeChecks = 0;

export function startScheduler(): void {
  if (running) return;
  running = true;
  console.log('[scheduler] Started monitoring scheduler');

  recoverOverdueJobs();

  pollTimer = setInterval(async () => {
    if (!running) return;
    await pollForWork();
  }, POLL_INTERVAL_MS);

  pollForWork();
}

export function stopScheduler(): void {
  running = false;
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
  console.log('[scheduler] Stopped monitoring scheduler');
}

/** Marks checks left 'running' by a previous server process as failed. */
export function recoverInterruptedChecks(): number {
  const db = getDb();
  const interrupted = db.prepare(
    `UPDATE check_runs SET status = 'error', completed_at = datetime('now'), error_message = 'Check was interrupted because the server stopped' WHERE status = 'running'`
  ).run();
  if (interrupted.changes > 0) {
    console.log(`[scheduler] Marked ${interrupted.changes} interrupted check(s) as failed`);
  }
  return interrupted.changes;
}

function recoverOverdueJobs(): void {
  const db = getDb();
  recoverInterruptedChecks();

  const overdue = db.prepare(
    `UPDATE websites SET next_check_at = datetime('now') WHERE monitoring_enabled = 1 AND (next_check_at IS NULL OR next_check_at < datetime('now', '-1 hour'))`
  ).run();
  if (overdue.changes > 0) {
    console.log(`[scheduler] Recovered ${overdue.changes} overdue monitoring job(s)`);
  }
}

async function pollForWork(): Promise<void> {
  if (!running || activeChecks >= MAX_CONCURRENT_CHECKS) return;

  const db = getDb();
  const available = MAX_CONCURRENT_CHECKS - activeChecks;

  const websites = db.prepare(
    `SELECT w.*, ws.id as ws_id FROM websites w
     JOIN workspaces ws ON ws.id = w.workspace_id
     WHERE w.monitoring_enabled = 1
       AND (w.next_check_at IS NULL OR w.next_check_at <= datetime('now'))
     ORDER BY w.next_check_at ASC
     LIMIT ?`
  ).all(available) as any[];

  for (const website of websites) {
    if (!running || activeChecks >= MAX_CONCURRENT_CHECKS) break;

    db.prepare(`UPDATE websites SET next_check_at = datetime('now', '+' || check_interval_seconds || ' seconds') WHERE id = ?`)
      .run(website.id);

    activeChecks++;
    runWebsiteChecks(website).finally(() => { activeChecks--; });
  }
}

async function runWebsiteChecks(website: any): Promise<void> {
  try {
    await runAvailabilityCheck(website.id);

    const db = getDb();
    const pages = db.prepare(
      'SELECT id FROM monitored_pages WHERE website_id = ? AND monitoring_enabled = 1'
    ).all(website.id) as any[];

    for (const page of pages) {
      if (!running) break;
      try {
        await runPageCheck(website.id, page.id);
      } catch (err) {
        console.error(`[scheduler] Page check failed for ${page.id}:`, err);
      }
    }

    const lastSsl = db.prepare(
      `SELECT started_at FROM check_runs WHERE website_id = ? AND check_type = 'ssl' ORDER BY started_at DESC LIMIT 1`
    ).get(website.id) as any;

    const sslHoursAgo = hoursSince(lastSsl?.started_at);

    if (sslHoursAgo >= SSL_CHECK_INTERVAL_HOURS) {
      try { await checkSsl(website.id); } catch (err) {
        console.error(`[scheduler] SSL check failed for ${website.id}:`, err);
      }
    }

    const lastLinks = db.prepare(
      `SELECT started_at FROM check_runs WHERE website_id = ? AND check_type = 'links' ORDER BY started_at DESC LIMIT 1`
    ).get(website.id) as any;

    const linkHoursAgo = hoursSince(lastLinks?.started_at);

    if (linkHoursAgo >= LINK_CHECK_INTERVAL_HOURS) {
      try { await checkLinks(website.id); } catch (err) {
        console.error(`[scheduler] Link check failed for ${website.id}:`, err);
      }
    }
    // Run AI protection analysis after all checks
    try {
      await runProtectionAnalysis(website.id);
    } catch (err) {
      console.error(`[scheduler] Protection analysis failed for ${website.id}:`, err);
    }
  } catch (err) {
    console.error(`[scheduler] Check failed for website ${website.id}:`, err);
  }
}

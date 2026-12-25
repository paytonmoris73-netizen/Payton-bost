export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}

/**
 * Parses a timestamp from the API. The server stores UTC times as
 * "YYYY-MM-DD HH:MM:SS" with no zone marker, which browsers would otherwise
 * read as local time (hours off outside UTC).
 */
export function parseServerDate(value: Date | string | null | undefined): Date {
  if (value instanceof Date) return value;
  if (!value) return new Date(NaN);
  const s = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(s)) return new Date(s.replace(' ', 'T') + 'Z');
  return new Date(s);
}

export function formatDate(date: Date | string): string {
  const d = parseServerDate(date);
  if (Number.isNaN(d.getTime())) return '--';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatTime(date: Date | string): string {
  const d = parseServerDate(date);
  if (Number.isNaN(d.getTime())) return '--';
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export function formatRelativeTime(date: Date | string): string {
  const d = parseServerDate(date);
  if (Number.isNaN(d.getTime())) return 'Never';
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'Just now'; // also covers small clock differences
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return formatDate(d);
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'healthy': return 'var(--color-success)';
    case 'warning': return 'var(--color-warning)';
    case 'critical': return 'var(--color-danger)';
    case 'offline': return 'var(--color-muted)';
    default: return 'var(--color-muted)';
  }
}

export function getSeverityLabel(severity: string): string {
  switch (severity) {
    case 'critical': return 'Critical';
    case 'warning': return 'Warning';
    case 'info': return 'Info';
    default: return severity;
  }
}

/** Formats a server timestamp as a local date and time, or '--' if missing. */
export function formatDateTime(date: Date | string | null | undefined): string {
  const d = parseServerDate(date);
  return Number.isNaN(d.getTime()) ? '--' : d.toLocaleString();
}

/** Maps the server's website health values to the status names the UI uses. */
export function healthToStatus(health: string | null | undefined): string {
  switch (health) {
    case 'healthy': return 'healthy';
    case 'warning': return 'warning';
    case 'critical': return 'critical';
    case 'offline': return 'offline';
    default: return 'offline';
  }
}

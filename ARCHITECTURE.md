# LeadGuard — Architecture

## Overview

LeadGuard is a premium SaaS for website monitoring and protection. It runs real HTTP checks against user-registered sites, detects issues (downtime, slow response, SSL problems, broken links), deduplicates them, and generates alerts.

## Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18, TypeScript, Vite, React Router, Recharts, Lucide |
| Backend | Express 5, TypeScript, tsx |
| Database | SQLite (better-sqlite3) for dev; PostgreSQL documented for prod |
| Testing | Vitest v1 |

## Directory Layout

```
src/                        # Frontend (React SPA)
  components/
    dashboard/              # Main dashboard with live stats
    websites/               # Website list + detail pages
    issues/                 # Issue tracker
    alerts/                 # Alert inbox
    scanner/                # Free public scanner
    landing/                # Marketing landing page
  lib/
    api.ts                  # Typed API client
    DataContext.tsx          # React context — real data + demo fallback

server/                     # Backend (Express)
  db/
    schema.ts               # SQLite schema + migrations
  services/
    urlValidator.ts         # SSRF protection (DNS, IP, port, protocol)
    monitor.ts              # HTTP monitoring engine
    issueDetector.ts        # Issue detection + fingerprint deduplication
    alertManager.ts         # Alert generation + deduplication
    scheduler.ts            # Database-backed job scheduler
  middleware/
    auth.ts                 # Dev auth adapter (fails closed in prod)
    rateLimit.ts            # IP-based rate limiting
  routes/
    websites.ts             # Website CRUD + check triggers
    issues.ts               # Issue list + status updates
    alerts.ts               # Alert list + read/dismiss
    dashboard.ts            # Aggregated stats
    scanner.ts              # Public scanner (no auth, rate limited)
  index.ts                  # Express entry point
  __tests__/
    urlValidator.test.ts    # SSRF protection tests
    api.test.ts             # Full API integration tests
```

## Key Design Decisions

### SSRF Protection
Every URL — whether from a registered website or the public scanner — passes through `urlValidator.ts` before any HTTP request is made. It:
1. Validates protocol (HTTP/HTTPS only)
2. Rejects credentials in URL
3. Blocks private/reserved IPs (127.x, 10.x, 172.16-31.x, 192.168.x, 169.254.x, 0.0.0.0, ::1)
4. Blocks internal hostnames (localhost, .local, .internal, cloud metadata endpoints)
5. Restricts ports to 80, 443, 8080, 8443
6. Resolves DNS and validates resolved IPs aren't private (prevents DNS rebinding)

### Issue Deduplication
Issues are deduplicated using a fingerprint: `sha256(website_id + type + subtype + detail_key)`. A new detection matching an existing open issue updates `last_seen_at` instead of creating a duplicate. Issues auto-resolve after configurable silence.

### Database-Backed Scheduling
The scheduler queries the database for websites due for a check (`next_check_at <= now`), processes them, then updates `next_check_at`. This survives restarts — no in-memory timers to lose.

### Auth Adapter
`middleware/auth.ts` provides a dev-mode adapter that auto-authenticates as `dev-user-1`. It checks `NODE_ENV` and **refuses to load in production** without a real auth provider configured. Fail-closed by design.

### Frontend Fallback
Every page fetches from the real API first. If the backend is unreachable or returns an error, the UI falls back to built-in demo data so the design is always presentable.

## Running

```bash
# Install
npm install --legacy-peer-deps

# Dev (frontend + backend concurrently)
npm run dev:all

# Frontend only
npm run dev

# Backend only
npm run dev:server

# Tests
npm test

# Type check
npx tsc -p tsconfig.server.json --noEmit   # server
npx tsc --noEmit                            # frontend
```

## API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/health` | No | Health check |
| GET | `/api/websites` | Yes | List websites |
| POST | `/api/websites` | Yes | Add website |
| GET | `/api/websites/:id` | Yes | Get website detail |
| DELETE | `/api/websites/:id` | Yes | Delete website |
| POST | `/api/websites/:id/check` | Yes | Trigger manual check |
| GET | `/api/websites/:id/checks` | Yes | Check history |
| GET | `/api/websites/:id/uptime` | Yes | Uptime data |
| POST | `/api/websites/:id/monitoring/pause` | Yes | Pause monitoring |
| POST | `/api/websites/:id/monitoring/resume` | Yes | Resume monitoring |
| GET | `/api/issues` | Yes | List issues (?status, ?severity) |
| PATCH | `/api/issues/:id` | Yes | Update issue status |
| GET | `/api/alerts` | Yes | List alerts |
| PATCH | `/api/alerts/:id/read` | Yes | Mark alert read |
| POST | `/api/alerts/read-all` | Yes | Mark all alerts read |
| GET | `/api/dashboard/stats` | Yes | Dashboard statistics |
| GET | `/api/dashboard/uptime` | Yes | Uptime history (30 days) |
| GET | `/api/dashboard/activity` | Yes | Recent activity feed |
| POST | `/api/scanner` | No* | Public website scanner |

*Rate limited: 5 scans/hour/IP

## Production Deployment Notes

1. **Database**: Switch to PostgreSQL. The schema uses standard SQL; adjust types as needed.
2. **Auth**: Replace the dev adapter with Clerk, Auth0, or your provider. The middleware expects `req.userId` to be set.
3. **Environment**: Set `NODE_ENV=production`. The auth adapter will refuse to start without a real provider.
4. **Rate Limiting**: The in-memory store works for single-instance. Use Redis for multi-instance.
5. **Monitoring**: The scheduler runs in-process. For high scale, extract it to a worker process.
6. **HTTPS**: Run behind a reverse proxy (nginx, Caddy) with TLS termination.

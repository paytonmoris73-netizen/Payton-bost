# LeadGuard quality audit report

Branch: `claude/ai-intelligence-automation`.
Part 1 (commit 49f29ba, Dec 20, 2026) covered the frontend bug audit, security
fixes (SQL injection, workspace checks, SSRF on redirects) and 26 security tests.
Part 2 (this report, Dec 24, 2026) covers the remaining sections.

All fixes below are covered by tests or were checked by running the app. 97 tests
pass (`npm test`), `npm run typecheck` is clean and `npm run build` succeeds.

## Backend and API testing

| Problem | Fix |
| --- | --- |
| Tests only passed while a dev server was already running on port 3001, and they wrote into the real `leadguard.db` | App creation split into `server/app.ts`; tests start their own server on a temporary database |
| Body that isn't valid JSON returned 500 | Returns 400 with a clear message; oversized body returns 413 |
| Unknown `/api/...` routes returned an HTML page | Return JSON 404 |
| `PUT /websites/:id` with a non-text name crashed (500); any interval over 60s accepted; changing the URL could create a duplicate hostname; a bad field could leave a half-saved update | Validates all fields first, bounds interval to 60s to 1 day, 409 on duplicate hostname, applies changes in one transaction |
| Monitored page URL accepted any text, including full URLs on other hosts; unknown page type caused a database error (500) | Page must be a path on the same site; type must be a known value; max 25 pages; duplicates rejected (409) |
| Negative `days` or `limit` query values built broken queries or returned every row | Clamped to valid ranges |
| Automation rules accepted any action type, conditions that weren't a list, and invalid triggers on update (database error) | Full validation of name, trigger, conditions, actions, alert type and cooldown |
| Manual check errors sent internal error text to the browser | Logged on the server; generic message to the browser |
| Website details and list never returned uptime, so the app always showed "--" | Both endpoints return 7-day uptime and 24-hour average response time |

## Security

| Problem | Fix |
| --- | --- |
| **Public scanner rate limit never worked**: the cleanup query compared two date formats and deleted every same-day record, so the count reset on every request | Consistent timestamps; test proves the 6th scan in an hour gets 429 |
| Link checker fetched monitored pages and followed redirects with no SSRF validation | Pages must be on the site's host and pass the validator; redirects are validated hop by hop |
| Scanner's link check followed redirects without validation | Same safe-redirect handling |
| SSL check opened a raw TLS connection without re-validating the host | Validates the host first |

Known remaining risk: DNS rebinding (a hostname that resolves to a public IP at
validation time and a private one at fetch time). Fixing it needs a custom HTTP
agent that pins the validated IP.

## Monitoring engine reliability

| Problem | Fix |
| --- | --- |
| SSL issues were "resolved" based on page checks, not SSL checks | Each issue type resolves from its own check type; one passing SSL check resolves an SSL issue |
| A page-down issue could be resolved by a different page's successful checks | Page issues only count checks of that page |
| Broken-link issues were never resolved, even after the link was fixed | Resolved when the link is re-checked and works |
| A manual check racing a scheduled check could hit the unique index and fail | Insert is race-safe |
| Checks cut off by a server stop stayed "running" forever | Marked as failed at startup |
| Response bodies were fully downloaded before truncating to 2 MB | Download stops at 2 MB |

## Database integrity

| Problem | Fix |
| --- | --- |
| Check times were stored as ISO text ("...T...Z") while queries compared against SQLite time text, so every "last 24 hours / 7 days" window included up to a day of extra data | All times written in SQLite format; migration 3 converts existing rows (values converted, nothing deleted) |
| Automation cooldowns and insight timing read UTC database times as local time, so on a computer outside UTC (for example Central time) cooldowns were skipped | Times parsed as UTC |
| Adding a website with pages wasn't atomic | One transaction |

Recommendation, not done: `check_runs` grows forever (about 580 rows per site
per day at the default 5-minute interval, more with extra pages). A retention job that keeps 90 days
would bound it. Not added because the audit rules say not to delete data
without approval.

## Performance

| Problem | Fix |
| --- | --- |
| One 849 kB JavaScript bundle loaded on every page | Pages load on demand; first load is now 61 kB plus React (181 kB), charts (485 kB) only load on pages with charts |
| Frontend kept showing demo data if it started before the API | Rechecks every 5 seconds until the API is up |
| Late API responses could overwrite newer data | Stale responses are ignored |

## Frontend bugs

| Problem | Fix |
| --- | --- |
| Websites with "warning" or "critical" health showed as "offline" (status names didn't match the server's) | Shared mapping matches the server |
| Website details charts used a field the API doesn't send, so all points had no date, and the response chart showed the oldest checks in reverse | Uses check start time, oldest first |
| Times from the server showed several hours off outside UTC ("5h ago" for a check made just now) | Server times parsed as UTC everywhere |
| Failed actions (check now, pause, delete, update issue, mark alerts read) failed silently | Error banner with the reason |
| Unknown URLs showed a blank page | Not-found page |
| A crash in one page blanked the whole app | Error boundary with Reload and Dashboard buttons |
| Sidebar counts showed demo numbers when the live API errored | Shows 0 in live mode |
| Phone menu was missing AI Intelligence, Automation and Protection | Added |

## Responsive design

Checked in code at 320, 375, 414, 768, 1024, 1280 and 1440 px widths (no
browser was available for screenshots in this audit).

- Card grids with 340 to 360 px minimum columns were wider than a 320 to 375 px
  phone screen and scrolled sideways. They now shrink to the screen width.
- Two-column layouts on AI Insights, Protection and Automation didn't stack on
  phones. One global rule now stacks every two-column layout under 900 px
  (replacing per-page copies on Dashboard and Settings).
- Three-up stat rows go to two columns under 380 px.

## Developer experience

| Problem | Fix |
| --- | --- |
| `npm run dev:all` used `&`, which in Windows Command Prompt runs the commands one after another, so the frontend never started | Cross-platform start script; Ctrl+C stops both |
| Vite proxy targeted `localhost`, which Node on Windows can resolve to IPv6 `::1` while the API listens on IPv4, making the app fall back to demo data | Proxy targets `127.0.0.1` |
| Port already in use crashed with a stack trace | Clear message |
| README described a different app (BunnyX) | Rewritten for LeadGuard |

## Still open (product gaps, not bugs)

- No real authentication; one dev workspace.
- No billing provider; "Free Plan" shown.
- Alerts are in-app only (no email or SMS).
- Reports and Agency pages use labeled sample data; Settings toggles don't save.
- Not yet tested on a real phone or on Windows by a person; the Windows stop
  behavior of `dev:all` (taskkill) is untested.

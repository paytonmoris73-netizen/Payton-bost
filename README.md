# LeadGuard

Website monitoring and protection for businesses that depend on their website.
LeadGuard checks each site's availability, key pages, SSL certificate and links,
opens issues when something breaks, resolves them when it recovers, and adds an
AI layer (baselines, anomalies, predictions, health scores) and automation rules
on top. See [ARCHITECTURE.md](./ARCHITECTURE.md) for how it fits together and
[docs/AUDIT_REPORT.md](./docs/AUDIT_REPORT.md) for the latest quality audit.

## Run it on your computer

You need [Node.js](https://nodejs.org) 20 or newer and Git.

```bash
git clone https://github.com/paytonmoris73-netizen/Payton-bost.git
cd Payton-bost
git checkout claude/ai-intelligence-automation
npm install
npm run dev:all
```

Then open http://localhost:5173. The API runs on port 3001 and the frontend
forwards `/api` calls to it. The SQLite database (`leadguard.db`) is created on
first run; no other setup is needed.

If you already cloned the repo earlier and are on `main`, run `git fetch origin`
before `git checkout claude/ai-intelligence-automation`. If Git refuses to switch
because you have local changes, `git stash` sets them aside and `git stash pop`
brings them back later.

`npm run dev:all` works in Windows Command Prompt, PowerShell, macOS and Linux.
Press Ctrl+C once to stop both servers.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev:all` | API and frontend together (use this one) |
| `npm run dev:server` | API only, restarts on file changes |
| `npm run dev` | Frontend only |
| `npm test` | All tests. Starts its own API on a temporary database, so nothing needs to be running and your data isn't touched |
| `npm run typecheck` | TypeScript check for frontend and server |
| `npm run build` | Production frontend build into `dist/` |

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3001` | API port (the frontend proxy follows it) |
| `DATABASE_PATH` | `./leadguard.db` | SQLite file location |

## Not built yet

- Accounts and sign-in: every request uses one local workspace, and the server
  refuses to start this way when `NODE_ENV=production`.
- Billing: no payment provider is connected; the app shows "Free Plan".
- Email or SMS alert delivery: alerts appear in the app only.
- Reports and Agency pages show labeled sample data.

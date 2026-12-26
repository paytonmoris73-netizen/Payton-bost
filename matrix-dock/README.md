# Matrix Dock

A clean, dark website where members get plans by the month or year, pay with cash or a snack
(Chips, Smarties, Ice cream, Other), stack points, and manage their plans. You accept everything in the Owner panel.

| Plan | Month | Year |
|---|---|---|
| Standard | $1.00 | $2.00 |
| Pro | $1.50 | $2.25 |
| Archer Matrix | $2.50 | $3.00 |

## Right now: preview mode

Open `index.html`. It works, but everything is saved **only on that one device**.
Other people's requests will **not** reach you until you do the steps below.

## Make it live (free)

1. Make a free project at <https://supabase.com>.
2. Open **SQL Editor**, paste all of [`supabase.sql`](supabase.sql), press **Run**.
   To use a different owner code, change `'320195'` in that file before you run it.
3. In **Project Settings → API**, copy the **Project URL** and the **anon** (or "publishable") key into `config.js`.
   Never use the `service_role` / secret key.
4. Put this folder online: drag it onto <https://app.netlify.com/drop>, or import the repo in Vercel
   with **Root Directory** = `matrix-dock`.
5. Open your site, **create your account**, tap your name, tap **Owner code**, type the code.
   Do this **before** you share the link. Only one owner can ever claim it.

Free Supabase projects pause after about a week with no visits; press **Restore** in Supabase if that happens.

## How it works

- **Buying:** a member picks a plan, says what they paid with, and how and when. It lands in **Owner → Requests**.
  Give it a **Confirm**, **Modify** or **Refuse**. Confirm only once you really have the snack.
- **Points:** earned when you confirm. With enough points a plan unlocks right away; you see it on your dashboard
  with how many points they had, and can refund it.
- **Plans:** members see theirs in **My Plans** and can ask for changes. You can pause, end or give plans.
- **Snacks and gift cards:** bought with points only. Hand one over, then **Mark given**.
  An active plan (not one unlocked with points) pays points every week (Standard 175, Pro 200, Archer Matrix 250; change them in Settings).
  Members sign the terms (by typing their username) before their first order.
- **Sponsors tab:** the links are listed in `sites.js`.
- **Gift code:** `MATRIX25` gives 25 points, once per account. Change it in Owner → Settings.
- **Terms of Service:** the text is in `terms.js`. Read it and edit anything that isn't how you do things.
- **Forgot password:** Owner → Members → **New password**.
- **Settings:** site name, payment options, price unit, points rate, how long points last, shop open/closed.

New requests show on the Owner tab while the site is open. It does not send texts or emails.

## Tests

```bash
node tests/rules.cjs                                     # preview rules
PSQL="psql -d docktest" node tests/rules.cjs --sql       # same rules on a fresh Postgres loaded with supabase.sql
node tests/e2e.cjs                                       # browser click-through, desktop and phone
```

The database test expects the `anon` and `authenticated` roles and an `extensions` schema, as Supabase has.

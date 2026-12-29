# STREAKUP

**Small wins. Real momentum.** A daily-challenge and consistency app built with Expo,
React Native, TypeScript, Expo Router and Firebase.

## Run it

Needs Node 22+.

```bash
cd streakup
npm install
npm start        # then press w (web), i (iOS), a (Android), or scan with Expo Go
```

With no `.env`, the app runs in **demo mode**: it is fully usable, data stays on the
device, and the screens that need a server say so.

## Connect Firebase

1. Create a Firebase project. Enable **Authentication → Email/Password** and **Firestore**.
2. `cp .env.example .env` and fill in the web app config.
3. Deploy rules and functions (Cloud Functions require the Blaze plan):

```bash
npm --prefix functions install
```

```bash
npx firebase-tools login
```

```bash
npx firebase-tools deploy --project YOUR_PROJECT_ID
```

4. Restart with `npx expo start --clear`.

The app uses the Firebase JS SDK, so no native Firebase configuration files are needed.

## Test

| Command | What it covers |
| --- | --- |
| `npm run typecheck` | Types for the app (`npm --prefix functions run typecheck` for functions) |
| `npm test` | Streaks (midnight, time zones, DST, breaks), points, daily drop, achievements, weekly missions, validation, sync merge |
| `npm run build:web && npm run e2e` | Browser flows against the exported web build |
| `npm run test:firebase` | Real client, security rules and Cloud Functions on the emulators (needs Java 21+) |

## Layout

```
src/app/         screens (Expo Router)
src/components/  design system and shared UI
src/theme/       colours, spacing, type
src/domain/      pure rules: streaks, engine, rewards, levels, achievements, weekly, recap
src/data/        challenge library (154 challenges, three sizes)
src/services/    backend interface: demo.ts and firebase.ts
src/store/       app state (persisted) and hooks
firebase/        Firestore and Storage rules
functions/       Cloud Functions (reuse src/domain)
```

`src/services/types.ts` is the seam between the app and its backend.

## Challenge engine

| Piece | Where | Notes |
| --- | --- | --- |
| Daily Drop | `domain/engine.ts` `buildDrop` | One Quick, Standard and Stretch; no repeats within 14 days; fixed once shown |
| Start, pause, complete | `store/index.ts` | A challenge completes at most once per local day |
| Streaks | `domain/streaks.ts` | Each completion keeps the local date it was made on, so travel and DST don't rewrite history |
| Points | `domain/rewards.ts` | A ledger derived from completions, never a stored balance; ids make repeats impossible; 6 rewarded missions a day |
| Levels | `domain/levels.ts` | Cosmetic unlocks only |
| Weekly missions | `domain/weekly.ts` | Monday to Sunday, opt-in |
| Recap | `domain/recap.ts` | Computed from that day's records, so nothing extra is stored |
| Server copy | `domain/server.ts`, `functions/` | Functions write `user_stats` and `user_rewards`; clients can only read them |

## Rules the product keeps

- A day with a completion extends the streak. Today never breaks it while still open.
- Rest days neither add nor break. They can't be backdated.
- Best streak, lifetime total and badges are never removed. Nothing restores a streak for money.
- Privacy is off by default. There is no direct messaging; reactions are predefined.
- Under-13s get no accounts, Circles or sharing. No ads or advertising identifiers.

## Data model

| Collection | Written by |
| --- | --- |
| `users/{uid}`, `users/{uid}/private/state` | owner |
| `public_profiles/{uid}` | owner, opted-in fields only; the streak figure by functions |
| `user_stats/{uid}`, `user_rewards/{uid_reward}` | functions only (points, level, streaks, ledger, accepted rest days) |
| `completions/{uid_challenge_date}` | owner, create only, within 14 days |
| `circles`, `circles/{id}/reactions`, `invites/{code}` | members, per rules |
| `circle_members/{circle_uid}` | owner of the row; weekly counts by functions only |
| `user_achievements` | functions only |
| `reports`, `blocked_users` | the reporting or blocking user |
| `challenges` | submissions enter as `pending` |
| `weekly_challenges`, `achievements` | reserved; definitions currently ship in the app |

## Before a public release

- **Activity is self-reported.** Users can't write points, streaks, achievements or counts,
  but a modified client could log a mission it didn't do, or date one up to 14 days back
  (the window that lets offline completions sync). The server refuses older rest days.
- Active challenges, Daily Drop picks and custom challenges sync in `users/{uid}/private/state`,
  where the newer device wins. The library ships in the app, not in Firestore.
- **Age is self-declared.** Get legal advice on COPPA, GDPR-K and store age rules.
- **Reports are only stored.** Someone needs to review them; there is no moderation tool,
  and public challenge publishing has no UI until there is one.
- The word filter in `validation.ts` is a first pass, not moderation.
- Add App Check, email verification and password reset, a privacy policy, a support
  address (Help screen) and your own bundle identifiers in `app.json`.
- Universal/app links need your domain's association files. `streakup://relay/<id>` works
  in development and store builds, not in Expo Go.
- STREAKUP PLUS has no purchases. Billing needs store products and a billing SDK.
- Sponsored cards are switched off in `components/Sponsored.tsx` and not placed on any screen.

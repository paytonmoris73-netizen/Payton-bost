# DAYFLOW

*Make every day flow.* Calendar, tasks, notes, routines, reminders, shared lists, search, insights and an on-device assistant for iOS and
Android (Expo, React Native, TypeScript, Firebase). Designed to run at $0: see [docs/COSTS.md](docs/COSTS.md).

## Plans

DAYFLOW has a Free plan and a Plus plan. Purchases are a development preview and nothing can be charged; see [docs/PLANS.md](docs/PLANS.md). Redeploy the Firestore rules after updating.

## Set up Firebase

1. Create a project in the [Firebase console](https://console.firebase.google.com) and add a **Web app**.
2. Authentication → Sign-in method: enable **Email/Password** and **Google**.
3. Firestore Database → create a database.
4. `cp .env.example .env` and paste the web app's values.
5. Deploy the security rules (required; the app relies on them for privacy and sharing). No composite indexes
   are needed. If you deployed an earlier version's rules, deploy again or the new features will be refused:

   ```bash
   npx firebase deploy --only firestore:rules --project YOUR_PROJECT_ID
   ```

These `EXPO_PUBLIC_` values ship inside the app. That is expected for Firebase; the rules are what protect data.

## Run

```bash
npm install
```

```bash
npx expo start
```

Scan the QR code with Expo Go. Email sign-in works there; **Google sign-in does not** (see below).

### Google sign-in on phones

Needs a development build (`npx expo run:ios` / `run:android`, or EAS Build):

- Set `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` (the Web client ID shown under the Google provider).
- Android: register an Android app in Firebase with package `com.dayflow.app` and your build's SHA-1.
- iOS: create an iOS app with bundle ID `com.dayflow.app`; set `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` and `EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME` (the reversed client ID).

## Run against local emulators (no Firebase account)

Needs Java 21+. Put these in `.env`:

```
EXPO_PUBLIC_FIREBASE_API_KEY=demo-key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=demo-dayflow.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=demo-dayflow
EXPO_PUBLIC_FIREBASE_APP_ID=demo-app
EXPO_PUBLIC_EMULATOR_HOST=127.0.0.1
```

Use your computer's LAN IP instead of `127.0.0.1` for a physical phone, `10.0.2.2` for the Android emulator.

```bash
npm run emulators
```

## Checks

```bash
npm run typecheck
```

```bash
npm test
```

```bash
npm run test:rules
```

## Layout

| Folder | Contents |
| --- | --- |
| `src/app` | Screens and navigation (Expo Router) |
| `src/components` | Reusable UI, forms, rows |
| `src/theme` | Design tokens |
| `src/logic` | Pure business rules: dates, recurrence, search, reminders, merging |
| `src/assistant` | On-device assistant engine, scheduler and the provider interface |
| `src/services` | Firebase, auth, notifications, offline write queue |
| `src/state` | Session and synced data |
| `src/types` | Shared types |

## Data and offline behaviour

Private data lives under `users/{uid}/…`, readable only by its owner. Lists live in `lists/{id}` with items inside the
document (up to 300), and invitations in `invites/{listId}_{email}`.

Every edit is queued on the device until the server confirms it, so offline work survives a restart. On reconnect it is
merged with the server copy: changes to different parts combine; if both sides changed the same field, the version
saved first is kept, you are told, and note text is also kept as a second copy.

Needs a connection: signing in, inviting, accepting, leaving or removing members, exporting, deleting the account,
and weather. Event and reminder times are local wall-clock times and don't shift with time zones.

## Sharing

A list is private until its owner invites an email address. No email is sent: the invitation appears in that person's
Notifications after they sign in with the address **and verify it**, so nobody can claim an invitation by signing up
with someone else's email.

## Reminders

Local notifications, scheduled for the next 30 days (at most 60 pending, because iOS keeps 64). Opening the app tops
them up. History is recorded when the app next runs. In a browser, alerts appear only while the app is open.

## Weather (optional)

Set `EXPO_PUBLIC_WEATHER_ENABLED=1`. It uses [Open-Meteo](https://open-meteo.com), which needs no key for
non-commercial use. Commercial use needs their paid plan: set `EXPO_PUBLIC_WEATHER_API_KEY` and the customer API URLs.
Location is requested only when you tap "Use my location".

## Not built

- AI language model (the assistant is rule-based; see [docs/ASSISTANT.md](docs/ASSISTANT.md)).
- Push notifications (needs a server; see docs/COSTS.md).
- Native home-screen widgets (see docs/WIDGETS.md).
- Subscriptions.
- Sign in with Apple. **Apple's App Store review generally requires it when Google sign-in is offered.**

# DAYFLOW

*Make every day flow.* A calendar, tasks, notes and routines app for iOS and Android (Expo, React Native, TypeScript, Firebase).

## Set up Firebase

1. Create a project in the [Firebase console](https://console.firebase.google.com) and add a **Web app**.
2. Authentication → Sign-in method: enable **Email/Password** and **Google**.
3. Firestore Database → create a database.
4. `cp .env.example .env` and paste the web app's values.
5. Deploy the security rules (required; the app relies on them for privacy):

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
| `src/logic` | Pure business rules: dates, recurrence, filtering |
| `src/services` | Firebase, auth, notifications, offline write queue |
| `src/state` | Session and synced data |
| `src/types` | Shared types |

## Data and offline behaviour

Data lives under `users/{uid}/…`, readable only by its owner. Every write is queued on the device until the server
confirms it, so offline changes survive a restart. Conflicting edits from two devices: the last write wins.
Event dates and times are local wall-clock values and don't shift with time zones.

## Not built yet

- AI assistant and daily briefing (the briefing shown is labelled sample text).
- Weather (labelled sample data).
- Subscriptions.
- Sign in with Apple. **Apple's App Store review generally requires it when Google sign-in is offered**, so add it before submitting.
- Per-event reminders; only the 8:00 AM daily reminder exists.

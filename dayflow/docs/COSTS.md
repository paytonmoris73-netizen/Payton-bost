# Running DAYFLOW for $0

| Piece | Cost | Limits to know |
| --- | --- | --- |
| Firebase Spark (Auth, Firestore) | Free, no billing account | Daily quotas, roughly 50,000 document reads, 20,000 writes and 20,000 deletes. When used up, requests fail until reset; you are not charged. Check current numbers at firebase.google.com/pricing. |
| Verification and reset emails | Free | Firebase rate-limits them. |
| Reminders | Free | Local notifications on the device. No server. |
| Assistant and briefing | Free | Rules on the device. Not an AI model. Conversations count toward Firestore quotas. |
| Voice | Free | Built into the device or browser; needs a development build on phones. |
| Expo Go and local builds | Free | EAS cloud builds have a limited free allowance. |
| Weather (optional, off by default) | Free for non-commercial use | Commercial use needs a paid Open-Meteo plan. |

**Never needed:** the Blaze plan, Cloud Functions, Cloud Storage, or any AI API key.

## Costs that publishing would bring (not incurred by this project)

- Apple Developer Program: about US$99 a year, needed for the App Store and TestFlight.
- Google Play developer account: about US$25 once.

## What would need a paid service or server

- **Push notifications** (for example "you've been invited"). Expo's push service is free, but something trusted has
  to send the message. On Firebase that is Cloud Functions, which requires Blaze. Invitations therefore appear inside the app.
- **An external AI provider.** See docs/ASSISTANT.md. Keys must stay on a server you run,
  never in the app, and both the server and the model usage may cost money.

## Subscriptions

Building and testing Free and Plus costs nothing. Actually selling Plus does not: see [PLANS.md](PLANS.md).

# Free and Plus

| | Free | Plus (proposed $5.99 a month or $39.99 a year) |
| --- | --- | --- |
| Tasks, calendar, notes, routines, reminders, sync, assistant | Yes | Yes |
| Planning | One day | A day, weekend or week |
| Insights | Totals and daily chart | Also monthly, weekly trend, categories, routine consistency |
| Accent themes | Blue, Violet | Also Emerald, Rose, Amber |
| Routine templates | Basic names | Also Deep work, Exam prep, Weekly reset with steps |
| Shared lists | 3 at a time | Unlimited |
| Dashboard promotion | One labelled card | None |

Prices, limits and sales copy are all in `src/config/plans.ts`. Add to it only what really exists.

## What works today, and what doesn't

**Purchases don't work.** No store is connected, the app says so, and nothing can be charged. The screens, the
entitlement record, the access gates and the billing interface are ready.

**The gates are in the app.** They control what the screens offer. A modified app could bypass them; they protect no
one else's data. Security rules do stop anyone from writing their own subscription record.

**Not built:** home screen widgets, cloud AI, an ad network.

## Turning on real subscriptions (costs money; not done)

1. Developer accounts: Apple $99 a year, Google Play $25 once. The stores also take a share of each sale.
2. Create the subscription products with the ids in `src/config/plans.ts`.
3. A server that verifies each purchase with the store and writes `entitlements/{uid}`, and updates it on renewal,
   cancellation, refund and billing retry. Cloud Functions needs Firebase's paid Blaze plan; a subscription service
   (several have free tiers) or another host are alternatives. Check current terms before choosing.
4. Implement `BillingProvider` in `src/services/billing.ts` with a store library (needs a development build).
5. Publish terms of use and a privacy policy and link them from the plans screen; both stores require this.
6. Test with each store's sandbox accounts before release.

The record the server writes:

```json
{ "plan": "plus", "period": "monthly|annual", "store": "app_store|play|web|manual",
  "expiresAt": 0, "graceUntil": null, "willRenew": true }
```

Times are in milliseconds. `willRenew: false` means cancelled but still paid for. `graceUntil` keeps access while a
failed renewal is retried. After both dates pass the account is Free again; no data is removed.

## Try Plus locally

With the emulators running:

```bash
node scripts/emulator-plan.mjs you@example.com active
```

States: `active`, `cancelled`, `grace`, `expired`, `free`. It only talks to the local emulators.

## Ads and analytics

The one ad is DAYFLOW's own promotion, shown on the dashboard. No ad network, no tracking. Connecting a network
needs a consent prompt first, plus the store privacy disclosures (and Apple's tracking prompt if it tracks).

Usage counts are **off unless switched on** (Settings → Privacy): how often upgrade screens, Plus features and ads
are opened, plus an optional 1–5 rating, at `users/{uid}/metrics/usage`. Account numbers come from Firebase
Authentication; conversion and retention can only be measured once a server records subscriptions.

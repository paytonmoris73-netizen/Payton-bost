# Earning from ads

Free accounts see one labelled banner on the dashboard. Plus accounts load none. Phones use Google AdMob, which is
free to join and pays you; the web app only shows DAYFLOW's own promotion.

**Out of the box it earns nothing.** Development builds show Google's test ads. Release builds show only DAYFLOW's
promotion until you add your own ids.

## To get paid

1. Create an AdMob account at https://admob.google.com. You must be 18 or older (a parent or guardian has to own the
   account otherwise), and you add your payment and tax details there.
2. Add the app once for Android and once for iOS. Create one **banner** ad unit for each.
3. Set these for your release build (they are public ids, not secrets):

   ```
   ADMOB_ANDROID_APP_ID=ca-app-pub-XXXX~YYYY
   ADMOB_IOS_APP_ID=ca-app-pub-XXXX~ZZZZ
   EXPO_PUBLIC_ADMOB_BANNER_ANDROID=ca-app-pub-XXXX/AAAA
   EXPO_PUBLIC_ADMOB_BANNER_IOS=ca-app-pub-XXXX/BBBB
   ```

4. In AdMob, under Privacy & messaging, publish the consent messages (required for people in Europe and some US states).
5. Publish a privacy policy, fill in the stores' data-safety forms saying the app shows ads, and publish the app
   (Apple $99 a year, Google $25 once). Link the store listing in AdMob and add the `app-ads.txt` file it gives you to
   your website. Ads are limited until AdMob has reviewed the app.

Ads need a development or release build (`npx expo run:android`), not Expo Go. After changing app ids, rebuild.

## Rules that protect your account

- **Never tap your own live ads**, or ask friends to. Google can close the account and keep the money.
- To try a release build, set `EXPO_PUBLIC_ADMOB_TEST=1` for test ads.
- If the app is meant for children under 13, different ad rules and settings apply. Sort that out before release.

## What to expect

A single small banner earns little until many people open the app every day. Ads are shown non-personalised, which
usually pays less than personalised ads but uses no information about the person to choose them.

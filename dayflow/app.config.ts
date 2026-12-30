import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Adds the plugins that depend on the environment: AdMob always, Google sign-in only when configured
 * (that plugin fails without its URL scheme).
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const iosUrlScheme = process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME;
  // The fallbacks are Google's public sample app ids, which only serve test ads. Put your own (from the
  // AdMob console) in the environment before a release build.
  const ads: [string, object] = [
    'react-native-google-mobile-ads',
    {
      androidAppId: process.env.ADMOB_ANDROID_APP_ID || 'ca-app-pub-3940256099942544~3347511713',
      iosAppId: process.env.ADMOB_IOS_APP_ID || 'ca-app-pub-3940256099942544~1458002511',
      delayAppMeasurementInit: true,
    },
  ];
  return {
    ...(config as ExpoConfig),
    plugins: [...(config.plugins ?? []), ads, ...(iosUrlScheme ? [['@react-native-google-signin/google-signin', { iosUrlScheme }] as [string, object]] : [])],
  };
};

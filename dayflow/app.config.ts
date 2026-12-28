import type { ConfigContext, ExpoConfig } from 'expo/config';

/** Adds the native Google sign-in URL scheme only when one is configured; the plugin fails without it. */
export default ({ config }: ConfigContext): ExpoConfig => {
  const iosUrlScheme = process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME;
  return {
    ...(config as ExpoConfig),
    plugins: [...(config.plugins ?? []), ...(iosUrlScheme ? [['@react-native-google-signin/google-signin', { iosUrlScheme }] as [string, object]] : [])],
  };
};

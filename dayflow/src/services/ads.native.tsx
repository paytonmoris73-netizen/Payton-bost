import { useEffect, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { bannerUnit } from '@/config/ads';

type Library = typeof import('react-native-google-mobile-ads');

// Expo Go and builds without the native module must still run.
let library: Library | null = null;
try {
  library = require('react-native-google-mobile-ads') as Library;
} catch {}

const ids = { android: process.env.EXPO_PUBLIC_ADMOB_BANNER_ANDROID, ios: process.env.EXPO_PUBLIC_ADMOB_BANNER_IOS };
const testing = __DEV__ || process.env.EXPO_PUBLIC_ADMOB_TEST === '1';
const unit = library ? bannerUnit(Platform.OS, ids, testing, library.TestIds.BANNER) : null;

let starting: Promise<boolean> | null = null;
/** Consent first, then the SDK. Only runs once a Free account is about to see an ad. */
function start(lib: Library) {
  starting ??= (async () => {
    try {
      // Shows Google's consent form where the law requires one and you've set it up in AdMob.
      await lib.AdsConsent.gatherConsent();
    } catch {
      // Offline or not configured: the check below uses whatever was decided before.
    }
    try {
      if (!(await lib.AdsConsent.getConsentInfo()).canRequestAds) return false;
      await lib.default().setRequestConfiguration({ maxAdContentRating: lib.MaxAdContentRating.PG });
      await lib.default().initialize();
      return true;
    } catch {
      return false;
    }
  })();
  return starting;
}

/** A banner to show, or null if there's no ad network here, no consent, or nothing loaded. */
export function useNetworkBanner(width: number): ReactNode {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!library || !unit) return;
    let live = true;
    void start(library).then((ok) => {
      // Let a later visit try again after being offline.
      if (!ok) starting = null;
      if (live) setReady(ok);
    });
    return () => {
      live = false;
    };
  }, []);
  if (!library || !unit || !ready || failed || width < 200) return null;
  const { BannerAd, BannerAdSize } = library;
  return (
    <BannerAd
      unitId={unit}
      size={BannerAdSize.INLINE_ADAPTIVE_BANNER}
      width={Math.floor(width)}
      maxHeight={100}
      // No personalised ads: nothing about the person is used to choose them.
      requestOptions={{ requestNonPersonalizedAdsOnly: true }}
      onAdFailedToLoad={() => setFailed(true)}
    />
  );
}

/** Where consent rules apply, people must be able to change their choice later. */
export function useAdPrivacyOptions(): (() => void) | null {
  const [needed, setNeeded] = useState(false);
  useEffect(() => {
    library?.AdsConsent.getConsentInfo().then(
      (info) => setNeeded(info.privacyOptionsRequirementStatus === library!.AdsConsentPrivacyOptionsRequirementStatus.REQUIRED),
      () => {},
    );
  }, []);
  return needed ? () => void library?.AdsConsent.showPrivacyOptionsForm().catch(() => {}) : null;
}

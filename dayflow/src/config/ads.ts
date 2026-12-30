/**
 * Which AdMob banner to load. Your own ids come from the environment (they are public, not secrets).
 * Without one, development builds show Google's test ads and release builds show no network ad at all,
 * so test ads never ship by accident.
 */
export function bannerUnit(platform: string, ids: { android?: string; ios?: string }, testing: boolean, testId: string): string | null {
  const own = platform === 'android' ? ids.android : platform === 'ios' ? ids.ios : undefined;
  if (platform !== 'android' && platform !== 'ios') return null;
  // Never click or load your own live ads while developing: AdMob can suspend the account.
  if (testing) return testId || null;
  return own?.trim() || null;
}

import type { ReactNode } from 'react';

/** Web has no AdMob. See ads.native.tsx for phones. */
export function useNetworkBanner(_width: number): ReactNode {
  return null;
}
export const useAdPrivacyOptions = (): (() => void) | null => null;

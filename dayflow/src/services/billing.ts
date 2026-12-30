import type { Period } from '../config/plans';

export type PurchaseResult = 'completed' | 'cancelled' | 'failed' | 'pending' | 'unavailable';

/**
 * The seam for a real store (App Store, Google Play or a web checkout). A provider only starts a
 * purchase; access comes from the server-written entitlement, never from what the provider says.
 */
export interface BillingProvider {
  available: boolean;
  purchase(period: Period): Promise<PurchaseResult>;
  /** Asks the store, and through it the server, to re-check past purchases. */
  restore(): Promise<PurchaseResult>;
}

export const noStore: BillingProvider = {
  available: false,
  purchase: async () => 'unavailable',
  restore: async () => 'unavailable',
};

export const billing: BillingProvider = noStore;

const MESSAGES: Record<Exclude<PurchaseResult, 'completed'>, string> = {
  unavailable: 'Purchases aren’t set up in this build. Nothing was charged.',
  cancelled: 'Purchase cancelled. Nothing was charged.',
  failed: 'The purchase didn’t go through. Check your store account before trying again.',
  pending: 'Your purchase is waiting for approval. Plus starts once the store confirms it.',
};

/** What to tell someone. `confirmed` is whether the server's record now shows Plus. */
export async function attempt(action: () => Promise<PurchaseResult>, confirmed: () => boolean, kind: 'purchase' | 'restore'): Promise<string> {
  let result: PurchaseResult;
  try {
    result = await action();
  } catch {
    result = 'failed';
  }
  if (result !== 'completed') return MESSAGES[result];
  if (confirmed()) return 'You have DAYFLOW Plus.';
  return kind === 'restore' ? 'No active subscription was found for this account.' : 'The store accepted it. Plus starts once it has been verified.';
}

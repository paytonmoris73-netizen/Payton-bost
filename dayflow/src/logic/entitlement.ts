/**
 * What a subscription record means. The record at `entitlements/{uid}` can only be written by a server
 * that has checked the purchase with the store; the app reads it and can never grant itself anything.
 */
export interface Entitlement {
  plan: 'plus';
  period: 'monthly' | 'annual';
  store: 'app_store' | 'play' | 'web' | 'manual';
  /** When the paid time ends (ms). */
  expiresAt: number;
  /** While a failed renewal is being retried, access lasts until this. */
  graceUntil?: number | null;
  willRenew: boolean;
}

export type PlanState = 'free' | 'active' | 'cancelled' | 'grace' | 'expired';
export interface Plan {
  plus: boolean;
  state: PlanState;
  until: number | null;
  period?: Entitlement['period'];
  store?: Entitlement['store'];
}

export const FREE: Plan = { plus: false, state: 'free', until: null };

/** Anything malformed counts as Free. */
export function planOf(e: unknown, now: number): Plan {
  const r = e as Partial<Entitlement> | null | undefined;
  if (!r || r.plan !== 'plus' || typeof r.expiresAt !== 'number') return FREE;
  const base = { period: r.period, store: r.store };
  if (now < r.expiresAt) return { ...base, plus: true, state: r.willRenew ? 'active' : 'cancelled', until: r.expiresAt };
  if (typeof r.graceUntil === 'number' && now < r.graceUntil) return { ...base, plus: true, state: 'grace', until: r.graceUntil };
  return { ...base, plus: false, state: 'expired', until: r.expiresAt };
}

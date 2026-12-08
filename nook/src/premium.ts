/**
 * Premium: a simulated subscription (test mode, like a demo). No payment
 * provider is connected and no money ever moves — this just flips a flag so
 * you can see what Premium unlocks. Labelled clearly in the UI.
 */
import type { Subscription } from "./types";

export const PLANS = {
  monthly: { id: "monthly" as const, price: 6.99, label: "Monthly", period: "/month" },
  yearly: { id: "yearly" as const, price: 49.99, label: "Yearly", period: "/year", savings: "Save 40%" },
};

export const FREE_LIMITS = {
  aiMessagesPerDay: 15,
  scansPerDay: 3,
  flashcardGensPerDay: 2,
};

export function isPremium(sub: Subscription): boolean {
  if (sub.plan === "free") return false;
  if (!sub.renewsAt) return true;
  return sub.renewsAt > Date.now();
}

export function startSubscription(plan: "monthly" | "yearly", now: number = Date.now()): Subscription {
  const period = plan === "monthly" ? 30 : 365;
  return { plan, startedAt: now, renewsAt: now + period * 86_400_000 };
}

export function cancelSubscription(): Subscription {
  return { plan: "free", startedAt: null, renewsAt: null };
}

export const PREMIUM_FEATURES = [
  "Unlimited AI tutor messages",
  "Unlimited scans & OCR solves",
  "Exam Mode study schedules",
  "Advanced learning analytics & weekly reports",
  "Voice tutor (read-aloud + speech input)",
  "Ad-free, priority support",
];

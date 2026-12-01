import { lazy, type ComponentType } from "react";
import type { Tab } from "./types";

/**
 * Screens that aren't needed for first paint are split into their own chunks.
 * Each loader is shared by `lazy()` and `preload`, so a hover/touch/idle preload and the real render
 * resolve the same module (one request, no duplicates).
 */
const loaders = {
  coach: () => import("./pages/Coach"),
  community: () => import("./pages/Community"),
  profile: () => import("./pages/Profile"),
  session: () => import("./pages/Session"),
} as const;

const make = <K extends keyof typeof loaders>(k: K) => lazy(loaders[k] as () => Promise<{ default: ComponentType }>);
export const Coach = make("coach");
export const Community = make("community");
export const Profile = make("profile");
export const Session = make("session");

const done = new Set<string>();
const load = (k: keyof typeof loaders) => {
  if (done.has(k)) return;
  done.add(k);
  loaders[k]().catch(() => done.delete(k)); // a failed fetch can be retried later
};

export const preloadTab = (t: Tab) => {
  if (t === "coach" || t === "profile" || t === "community") load(t);
};
export const preloadSession = () => load("session");

/** After first paint, fetch the remaining chunks when the browser is idle (skipped on Save-Data / 2g). */
export function preloadIdle() {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (c?.saveData || c?.effectiveType === "2g" || c?.effectiveType === "slow-2g") return;
  const run = () => (load("coach"), load("community"), load("profile"), load("session"));
  if ("requestIdleCallback" in window) window.requestIdleCallback(run, { timeout: 4000 });
  else setTimeout(run, 2000);
}

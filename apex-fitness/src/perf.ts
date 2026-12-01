/**
 * Adaptive quality engine.
 *
 * Three tiers share one design language (see index.css); they only change HOW it is painted:
 *   high         – blurred glass, soft shadows, ambient glow
 *   balanced     – blur on the nav bar only, lighter shadows
 *   performance  – no backdrop blur, flat shadows, shorter transitions
 *
 * The tier starts from conservative hardware hints, then follows measured frame times.
 * Frames are only sampled in short bursts after real interaction (scroll, tap, key, navigation),
 * so an idle app runs no animation-frame loop at all.
 *
 * `decide()` is pure so thresholds/hysteresis can be unit tested without a browser.
 */

export type Tier = "high" | "balanced" | "performance";
export type QualityPref = "auto" | Tier;
export type MotionPref = "auto" | "reduce";

const ORDER: Tier[] = ["performance", "balanced", "high"];

/* ---------- initial guess ---------- */

export interface Signals {
  cores?: number;
  memoryGb?: number;
  saveData?: boolean;
  effectiveType?: string;
  /** Rendered pixels (css width × height × dpr²). */
  pixels?: number;
}

/**
 * Conservative start. Unknown signals count as neutral (Safari exposes neither memory nor save-data),
 * so most devices start `balanced` and earn `high` from measured frames rather than from a guess.
 */
export function initialTier(s: Signals): Tier {
  let score = 0;
  if (s.cores !== undefined) score += s.cores <= 2 ? -2 : s.cores <= 4 ? -1 : s.cores >= 8 ? 1 : 0;
  if (s.memoryGb !== undefined) score += s.memoryGb <= 2 ? -2 : s.memoryGb <= 4 ? -1 : s.memoryGb >= 8 ? 1 : 0;
  if (s.saveData) score -= 2;
  if (s.effectiveType === "slow-2g" || s.effectiveType === "2g") score -= 1;
  if (s.pixels !== undefined && s.pixels > 8_300_000) score -= 1; // 4K-class surfaces cost more to blur
  if (score >= 2) return "high";
  if (score <= -3) return "performance";
  return "balanced";
}

/* ---------- hysteresis ---------- */

export interface Sample {
  /** 95th percentile frame time in ms. */
  p95: number;
  /** Share of frames slower than JANK_MS. */
  jank: number;
}

export interface Ctl {
  tier: Tier;
  bad: number;
  good: number;
  /** Timestamp of the last tier change. */
  changedAt: number;
  /** The highest tier we may return to (lowered if a promotion was immediately undone). */
  ceiling: Tier;
  /** When the last promotion happened (to detect a failed promotion). */
  promotedAt: number;
}

export const JANK_MS = 25;
export const BAD = { p95: 34, jank: 0.2 };
export const GOOD = { p95: 20, jank: 0.04 };
export const DOWN_AFTER = 2; // consecutive bad windows
export const UP_AFTER = 8; // consecutive good windows
export const UP_COOLDOWN_MS = 30_000;
export const FAILED_PROMOTION_MS = 60_000;

export const newCtl = (tier: Tier, now = 0): Ctl => ({ tier, bad: 0, good: 0, changedAt: now, ceiling: "high", promotedAt: -Infinity });

const idx = (t: Tier) => ORDER.indexOf(t);

/** Feed one measured window; returns the next controller state (never mutates). */
export function decide(c: Ctl, s: Sample, now: number): Ctl {
  const isBad = s.p95 > BAD.p95 || s.jank > BAD.jank;
  const isGood = s.p95 <= GOOD.p95 && s.jank <= GOOD.jank;
  const next: Ctl = { ...c, bad: isBad ? c.bad + 1 : 0, good: isGood ? c.good + 1 : 0 };

  if (next.bad >= DOWN_AFTER && idx(c.tier) > 0) {
    const failedPromotion = now - c.promotedAt < FAILED_PROMOTION_MS;
    return {
      ...next,
      tier: ORDER[idx(c.tier) - 1],
      bad: 0,
      good: 0,
      changedAt: now,
      // A promotion that got undone straight away means this device can't hold that tier: stop trying.
      ceiling: failedPromotion ? ORDER[idx(c.tier) - 1] : c.ceiling,
    };
  }
  if (next.good >= UP_AFTER && idx(c.tier) < idx(c.ceiling) && now - c.changedAt >= UP_COOLDOWN_MS) {
    return { ...next, tier: ORDER[idx(c.tier) + 1], bad: 0, good: 0, changedAt: now, promotedAt: now };
  }
  return next;
}

/** p95 + jank share of a list of frame durations (ms). Outliers from a sleeping tab are ignored. */
export function summarize(frames: number[]): Sample | null {
  const f = frames.filter((x) => x > 0 && x < 250).sort((a, b) => a - b);
  if (f.length < 30) return null;
  return { p95: f[Math.min(f.length - 1, Math.floor(f.length * 0.95))], jank: f.filter((x) => x > JANK_MS).length / f.length };
}

/* ---------- browser side ---------- */

const PREF_KEY = "lunor-display";
interface StoredPrefs {
  quality: QualityPref;
  motion: MotionPref;
  /** Last measured tier, used only as a starting hint. */
  hint?: Tier;
  ceiling?: Tier;
}

const read = (): StoredPrefs => {
  try {
    const v = JSON.parse(localStorage.getItem(PREF_KEY) ?? "{}") as Partial<StoredPrefs>;
    const okT = (t: unknown): t is Tier => t === "high" || t === "balanced" || t === "performance";
    return {
      quality: v.quality === "auto" || okT(v.quality) ? v.quality : "auto",
      motion: v.motion === "reduce" ? "reduce" : "auto",
      hint: okT(v.hint) ? v.hint : undefined,
      ceiling: okT(v.ceiling) ? v.ceiling : undefined,
    };
  } catch {
    return { quality: "auto", motion: "auto" };
  }
};
const write = (p: StoredPrefs) => {
  try {
    localStorage.setItem(PREF_KEY, JSON.stringify(p));
  } catch {
    /* private mode / full: the choice just won't persist */
  }
};

type Listener = () => void;
const listeners = new Set<Listener>();
let prefs: StoredPrefs = { quality: "auto", motion: "auto" };
let ctl: Ctl = newCtl("balanced");
let started = false;

const root = () => document.documentElement;
const reducedByOs = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

const REDUCE_CSS = "*,*::before,*::after{animation-duration:1ms!important;animation-iteration-count:1!important;transition-duration:1ms!important;scroll-behavior:auto!important}";

function apply() {
  const tier = prefs.quality === "auto" ? ctl.tier : prefs.quality;
  root().dataset.quality = tier;
  const reduce = prefs.motion === "reduce" || reducedByOs();
  root().dataset.motion = reduce ? "reduce" : "full";
  // Only the in-app switch needs the blanket rule (the OS preference is handled by a media query in CSS).
  let tag = document.getElementById("lunor-reduce-motion");
  if (prefs.motion === "reduce" && !tag) {
    tag = document.createElement("style");
    tag.id = "lunor-reduce-motion";
    tag.textContent = REDUCE_CSS;
    document.head.appendChild(tag);
  } else if (prefs.motion !== "reduce" && tag) tag.remove();
  listeners.forEach((l) => l());
}

export const getDisplay = () => ({ quality: prefs.quality, motion: prefs.motion, tier: (prefs.quality === "auto" ? ctl.tier : prefs.quality) as Tier });
export const subscribeDisplay = (l: Listener) => (listeners.add(l), () => void listeners.delete(l));

export function setQualityPref(q: QualityPref) {
  prefs = { ...prefs, quality: q };
  write(prefs);
  apply();
}
export function setMotionPref(m: MotionPref) {
  prefs = { ...prefs, motion: m };
  write(prefs);
  apply();
}

/** True when animations should be skipped in JS (e.g. delaying an unmount for an exit animation). */
export const motionReduced = () => root().dataset.motion === "reduce";

function signals(): Signals {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
  const dpr = window.devicePixelRatio || 1;
  return {
    cores: nav.hardwareConcurrency || undefined,
    memoryGb: nav.deviceMemory,
    saveData: nav.connection?.saveData,
    effectiveType: nav.connection?.effectiveType,
    pixels: screen.width * screen.height * dpr * dpr,
  };
}

/** Start once at boot. Returns a stop function (used by tests / HMR). */
export function startQuality(): () => void {
  if (started) return () => {};
  started = true;
  prefs = read();
  const guess = initialTier(signals());
  // A remembered measurement only ever lowers the starting point; promotion must be re-earned.
  const start = prefs.hint && ORDER.indexOf(prefs.hint) < ORDER.indexOf(guess) ? prefs.hint : guess;
  ctl = { ...newCtl(start, performance.now()), ceiling: prefs.ceiling ?? "high" };
  apply();

  let frames: number[] = [];
  let raf = 0;
  let last = 0;
  let sampling = false;
  let stopTimer = 0;

  const loop = (t: number) => {
    if (last) frames.push(t - last);
    last = t;
    raf = requestAnimationFrame(loop);
  };
  const flush = () => {
    const s = summarize(frames);
    frames = [];
    if (!s || prefs.quality !== "auto") return;
    const before = ctl.tier;
    ctl = decide(ctl, s, performance.now());
    if (ctl.tier !== before) {
      prefs = { ...prefs, hint: ctl.tier, ceiling: ctl.ceiling };
      write(prefs);
      apply();
    }
  };
  const stop = () => {
    if (!sampling) return;
    sampling = false;
    cancelAnimationFrame(raf);
    last = 0;
    flush();
  };
  /** Sample for ~1.5 s after an interaction; extend while interaction continues. */
  const burst = () => {
    if (document.hidden || prefs.quality !== "auto" || root().dataset.motion === "reduce") return;
    if (!sampling) {
      sampling = true;
      frames = [];
      last = 0;
      raf = requestAnimationFrame(loop);
    }
    clearTimeout(stopTimer);
    stopTimer = window.setTimeout(stop, 1500);
  };

  const opts: AddEventListenerOptions = { passive: true, capture: true };
  const events = ["scroll", "pointerdown", "keydown", "touchmove"] as const;
  events.forEach((e) => window.addEventListener(e, burst, opts));
  const onHide = () => document.hidden && stop();
  document.addEventListener("visibilitychange", onHide);
  const mq = matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener?.("change", apply);

  return () => {
    started = false;
    stop();
    clearTimeout(stopTimer);
    events.forEach((e) => window.removeEventListener(e, burst, opts));
    document.removeEventListener("visibilitychange", onHide);
    mq.removeEventListener?.("change", apply);
  };
}

/** Test hook. */
export const __burst = () => window.dispatchEvent(new Event("scroll"));

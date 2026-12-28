import { getSnapshot } from "../data/store";

let ctx: AudioContext | null = null;

/** Optional tactile/audio confirmation. Off by default; each channel is a separate setting. */
export function feedback(kind: "tap" | "success") {
  const { sounds, haptics } = getSnapshot().settings;
  if (haptics && typeof navigator.vibrate === "function") navigator.vibrate(kind === "success" ? [12, 40, 12] : 8);
  if (sounds && typeof AudioContext !== "undefined") {
    try {
      ctx ??= new AudioContext();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = kind === "success" ? 880 : 520;
      g.gain.setValueAtTime(0.04, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12);
      o.connect(g).connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + 0.12);
    } catch {
      /* Audio is optional. */
    }
  }
}

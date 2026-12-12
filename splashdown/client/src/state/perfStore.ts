import { create } from 'zustand';

interface PerfState {
  fps: number;
  frameTimeMs: number;
  dynamicScaleMultiplier: number;
  dynamicResolutionEnabled: boolean;
  latencyMs: number | null;
  internalWidth: number;
  internalHeight: number;
  drawCalls: number;
  recordFrame: (frameTimeMs: number) => void;
  setDynamicResolutionEnabled: (enabled: boolean) => void;
  setLatencyMs: (ms: number) => void;
  setInternalResolution: (width: number, height: number) => void;
  setDrawCalls: (n: number) => void;
}

const SAMPLE_WINDOW = 30;
const TARGET_FRAME_MS = 1000 / 60;
const MIN_SCALE = 0.6;
const MAX_SCALE = 1;
const PUBLISH_INTERVAL_MS = 250; // throttles React-visible fps/frameTime updates; the scale adjustment itself still runs every frame

let samples: number[] = [];
let lastPublishAt = 0;

export const usePerfStore = create<PerfState>((set, get) => ({
  fps: 60,
  frameTimeMs: TARGET_FRAME_MS,
  dynamicScaleMultiplier: 1,
  dynamicResolutionEnabled: false,
  latencyMs: null,
  internalWidth: 0,
  internalHeight: 0,
  drawCalls: 0,

  recordFrame: (frameTimeMs) => {
    samples.push(frameTimeMs);
    if (samples.length > SAMPLE_WINDOW) samples.shift();
    if (samples.length < SAMPLE_WINDOW) return;

    const avg = samples.reduce((a, b) => a + b, 0) / samples.length;

    let nextScale = get().dynamicScaleMultiplier;
    if (get().dynamicResolutionEnabled) {
      if (avg > TARGET_FRAME_MS * 1.35 && nextScale > MIN_SCALE) {
        nextScale = Math.max(MIN_SCALE, nextScale - 0.05);
      } else if (avg < TARGET_FRAME_MS * 1.05 && nextScale < MAX_SCALE) {
        nextScale = Math.min(MAX_SCALE, nextScale + 0.02);
      }
    } else {
      nextScale = 1;
    }

    const now = performance.now();
    if (now - lastPublishAt >= PUBLISH_INTERVAL_MS) {
      lastPublishAt = now;
      set({ fps: 1000 / avg, frameTimeMs: avg, dynamicScaleMultiplier: nextScale });
    } else if (nextScale !== get().dynamicScaleMultiplier) {
      set({ dynamicScaleMultiplier: nextScale });
    }
  },

  setDynamicResolutionEnabled: (enabled) => {
    samples = [];
    set({ dynamicResolutionEnabled: enabled, dynamicScaleMultiplier: 1 });
  },

  setLatencyMs: (ms) => set({ latencyMs: ms }),
  setInternalResolution: (width, height) => set({ internalWidth: width, internalHeight: height }),
  setDrawCalls: (n) => set({ drawCalls: n }),
}));

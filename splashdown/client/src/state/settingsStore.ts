import { create } from 'zustand';

export type AspectPreset = 'native' | '16_10' | '4_3_stretched' | '5_4_stretched' | '3_2' | 'custom';
export type QualityPreset = 'performance' | 'balanced' | 'high' | 'ultra' | 'custom';
export type FpsLimit = 30 | 60 | 90 | 120 | 144 | 165 | 240 | 'unlimited';
export type ShadowQuality = 'off' | 'low' | 'medium' | 'high';
export type EffectQuality = 'low' | 'medium' | 'high';

export interface DisplaySettings {
  aspectPreset: AspectPreset;
  customWidth: number;
  customHeight: number;
  /** When true, the internal render aspect ratio differs from the real viewport and is stretched to fill it (no black bars). */
  stretched: boolean;
  /** Multiplier on the internal render resolution — supersampling above 1, perf saving below 1. */
  renderScale: number;
  fullscreen: boolean;
  fpsLimit: FpsLimit;
  /** Real meaning: true = present via requestAnimationFrame (browser-vsync'd to the display). false = present on a fixed timer instead, which can tear but isn't rate-limited by the display. There is no way for a web page to control real OS/driver VSync. */
  vsync: boolean;
}

export interface GraphicsSettings {
  quality: QualityPreset;
  shadowQuality: ShadowQuality;
  waterQuality: EffectQuality;
  particleQuality: EffectQuality;
  viewDistance: number; // meters, drives fog far + culling hints
  antialiasing: boolean;
  dynamicResolution: boolean;
  showPerfMonitor: boolean;
}

export const ASPECT_PRESETS: Record<Exclude<AspectPreset, 'custom'>, { label: string; ratio: number; stretchedByDefault: boolean }> = {
  native: { label: 'Native 16:9', ratio: 16 / 9, stretchedByDefault: false },
  '16_10': { label: '16:10', ratio: 16 / 10, stretchedByDefault: false },
  '4_3_stretched': { label: '4:3 Stretched', ratio: 4 / 3, stretchedByDefault: true },
  '5_4_stretched': { label: '5:4 Stretched', ratio: 5 / 4, stretchedByDefault: true },
  '3_2': { label: '3:2', ratio: 3 / 2, stretchedByDefault: true },
};

export const RESOLUTION_CHOICES = [
  { width: 1280, height: 720 },
  { width: 1600, height: 900 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 },
  { width: 3840, height: 2160 },
];

export const QUALITY_PRESET_VALUES: Record<Exclude<QualityPreset, 'custom'>, Omit<GraphicsSettings, 'quality' | 'showPerfMonitor'>> = {
  performance: { shadowQuality: 'off', waterQuality: 'low', particleQuality: 'low', viewDistance: 45, antialiasing: false, dynamicResolution: true },
  balanced: { shadowQuality: 'low', waterQuality: 'medium', particleQuality: 'medium', viewDistance: 70, antialiasing: false, dynamicResolution: true },
  high: { shadowQuality: 'medium', waterQuality: 'high', particleQuality: 'high', viewDistance: 95, antialiasing: true, dynamicResolution: false },
  ultra: { shadowQuality: 'high', waterQuality: 'high', particleQuality: 'high', viewDistance: 140, antialiasing: true, dynamicResolution: false },
};

export interface FullSettings {
  display: DisplaySettings;
  graphics: GraphicsSettings;
}

export const DEFAULT_SETTINGS: FullSettings = {
  display: {
    aspectPreset: 'native',
    customWidth: 1920,
    customHeight: 1080,
    stretched: false,
    renderScale: 1,
    fullscreen: false,
    fpsLimit: 'unlimited',
    vsync: true,
  },
  graphics: {
    quality: 'high',
    ...QUALITY_PRESET_VALUES.high,
    showPerfMonitor: false,
  },
};

const STORAGE_KEY = 'splashdown_settings_v1';

function loadStoredSettings(): FullSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      display: { ...DEFAULT_SETTINGS.display, ...parsed.display },
      graphics: { ...DEFAULT_SETTINGS.graphics, ...parsed.graphics },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function persist(settings: FullSettings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // localStorage unavailable (private mode etc) — settings just won't survive reload.
  }
}

interface SettingsState {
  /** Currently in effect — the renderer/engine reads this. */
  applied: FullSettings;
  /** Being edited in the Settings screen, not yet active. */
  pending: FullSettings;
  /** Set while a just-applied change is awaiting confirmation; holds what to roll back to. */
  pendingConfirmation: { previous: FullSettings; deadline: number } | null;

  setPendingDisplay: (patch: Partial<DisplaySettings>) => void;
  setPendingGraphics: (patch: Partial<GraphicsSettings>) => void;
  setPendingQualityPreset: (preset: QualityPreset) => void;
  resetPendingToApplied: () => void;
  apply: (confirmWindowMs?: number) => void;
  confirmKeep: () => void;
  revertNow: () => void;
}

export const useSettingsStore = create<SettingsState>((set, get) => {
  const initial = loadStoredSettings();
  return {
    applied: initial,
    pending: initial,
    pendingConfirmation: null,

    setPendingDisplay: (patch) => set((s) => ({ pending: { ...s.pending, display: { ...s.pending.display, ...patch } } })),

    setPendingGraphics: (patch) => set((s) => ({ pending: { ...s.pending, graphics: { ...s.pending.graphics, ...patch } } })),

    setPendingQualityPreset: (preset) =>
      set((s) => ({
        pending: {
          ...s.pending,
          graphics:
            preset === 'custom'
              ? { ...s.pending.graphics, quality: 'custom' }
              : { ...s.pending.graphics, quality: preset, ...QUALITY_PRESET_VALUES[preset] },
        },
      })),

    resetPendingToApplied: () => set((s) => ({ pending: s.applied })),

    apply: (confirmWindowMs = 15000) => {
      const previous = get().applied;
      const next = get().pending;
      set({ applied: next, pendingConfirmation: { previous, deadline: performance.now() + confirmWindowMs } });
    },

    confirmKeep: () => {
      persist(get().applied);
      set({ pendingConfirmation: null });
    },

    revertNow: () => {
      const confirmation = get().pendingConfirmation;
      if (!confirmation) return;
      set({ applied: confirmation.previous, pending: confirmation.previous, pendingConfirmation: null });
    },
  };
});

import { ASPECT_PRESETS, type DisplaySettings } from '../state/settingsStore';

/** The aspect ratio (width/height) the 3D scene should actually be rendered at. */
export function resolveTargetAspect(display: DisplaySettings, viewportAspect: number): number {
  if (display.aspectPreset === 'custom') return display.customWidth / display.customHeight;
  if (display.aspectPreset === 'native') return viewportAspect;
  return ASPECT_PRESETS[display.aspectPreset].ratio;
}

export interface ContainerBox {
  width: number;
  height: number;
  left: number;
  top: number;
}

/**
 * CSS box for the canvas element.
 * - native aspect, or stretched mode: the canvas fills the whole viewport (100%),
 *   so a mismatched internal render aspect gets non-uniformly stretched by the
 *   browser compositor to fill it — that IS stretched resolution.
 * - non-stretched custom aspect: the canvas is sized/centered to the correct
 *   proportions within the viewport (classic pillar/letterbox), so nothing
 *   gets distorted; the app background shows through the bars.
 */
export function computeContainerBox(display: DisplaySettings, viewportW: number, viewportH: number): ContainerBox {
  if (display.stretched || display.aspectPreset === 'native') {
    return { width: viewportW, height: viewportH, left: 0, top: 0 };
  }
  const targetAspect = resolveTargetAspect(display, viewportW / viewportH);
  let width = viewportW;
  let height = width / targetAspect;
  if (height > viewportH) {
    height = viewportH;
    width = height * targetAspect;
  }
  return { width, height, left: (viewportW - width) / 2, top: (viewportH - height) / 2 };
}

/** Internal drawing-buffer resolution (device pixels) the renderer should use. */
export function computeInternalResolution(
  display: DisplaySettings,
  box: ContainerBox,
  extraScale = 1,
): { width: number; height: number } {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const scale = display.renderScale * extraScale;
  const aspect = resolveTargetAspect(display, box.width / box.height);
  const height = Math.max(2, Math.round(box.height * dpr * scale));
  const width = Math.max(2, Math.round(height * aspect));
  return { width, height };
}

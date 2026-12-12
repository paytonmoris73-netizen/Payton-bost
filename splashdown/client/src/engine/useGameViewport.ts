import { useMemo } from 'react';
import { useSettingsStore } from '../state/settingsStore';
import { useWindowSize } from './useWindowSize';
import { computeContainerBox, type ContainerBox } from './resolutionMath';

/**
 * The CSS box the game canvas should occupy. Native/stretched modes fill the
 * whole viewport (stretching happens inside the renderer, see
 * ResolutionController). A non-stretched custom aspect gets a centered,
 * correctly-proportioned box instead — the app background shows through
 * around it as pillar/letterbox bars.
 */
export function useGameViewport(): ContainerBox {
  const display = useSettingsStore((s) => s.applied.display);
  const { width, height } = useWindowSize();
  return useMemo(() => computeContainerBox(display, width, height), [display, width, height]);
}

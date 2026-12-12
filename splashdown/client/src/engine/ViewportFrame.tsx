import type { CSSProperties, ReactNode } from 'react';
import { useGameViewport } from './useGameViewport';

/**
 * Positions children over the actual 3D game viewport box — the full
 * window in native/stretched display modes, or a centered,
 * correctly-proportioned pillar/letterboxed box otherwise. Both the
 * <Canvas> and the HUD mount inside this so the crosshair always lines up
 * with the rendered scene, even when the viewport isn't full-window.
 */
export function ViewportFrame({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  const box = useGameViewport();
  return (
    <div
      style={{
        position: 'absolute',
        left: box.left,
        top: box.top,
        width: box.width,
        height: box.height,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

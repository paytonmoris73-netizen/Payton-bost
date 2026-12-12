import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useSettingsStore } from '../state/settingsStore';
import { usePerfStore } from '../state/perfStore';

/**
 * A real FPS limiter and VSync toggle, not a cosmetic label.
 *
 * Registering a useFrame callback with a render priority > 0 tells R3F to
 * stop auto-rendering at the end of its loop and hand that job to us — every
 * other useFrame subscriber (input, physics, VFX, the resolution controller)
 * keeps running every rAF tick for full responsiveness, but the actual
 * gl.render() present call only happens when we decide it should.
 *
 * VSync on: we gate render calls inside the rAF-driven tick itself, so
 * presentation stays aligned to the browser's compositor (as close to real
 * VSync as a web page gets). VSync off: presentation instead comes from an
 * independent fixed-interval timer, decoupled from rAF/vblank — genuinely
 * capable of tearing, exactly as the Settings copy says.
 */
export function FrameRateController() {
  const { gl, scene, camera } = useThree();
  const display = useSettingsStore((s) => s.applied.display);
  const lastRenderAt = useRef(0);
  const timerRef = useRef<number | null>(null);

  const targetIntervalMs = display.fpsLimit === 'unlimited' ? 0 : 1000 / display.fpsLimit;

  useEffect(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (!display.vsync) {
      const interval = Math.max(targetIntervalMs, 1);
      timerRef.current = window.setInterval(() => {
        gl.render(scene, camera);
        usePerfStore.getState().setDrawCalls(gl.info.render.calls);
        if (import.meta.env.DEV) (window as any).__SD_RENDER_COUNT__ = ((window as any).__SD_RENDER_COUNT__ ?? 0) + 1;
      }, interval);
    }
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [display.vsync, targetIntervalMs, gl, scene, camera]);

  useFrame(() => {
    if (import.meta.env.DEV) (window as any).__SD_TICK_COUNT__ = ((window as any).__SD_TICK_COUNT__ ?? 0) + 1;
    if (!display.vsync) return; // the timer above owns presentation instead
    const now = performance.now();
    if (targetIntervalMs > 0 && now - lastRenderAt.current < targetIntervalMs) return;
    lastRenderAt.current = now;
    gl.render(scene, camera);
    usePerfStore.getState().setDrawCalls(gl.info.render.calls);
    if (import.meta.env.DEV) (window as any).__SD_RENDER_COUNT__ = ((window as any).__SD_RENDER_COUNT__ ?? 0) + 1;
  }, 1);

  return null;
}

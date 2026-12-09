/**
 * The real elapsed-time playhead a lesson runs on. Both Whiteboard's
 * getElapsedMs prop and narration playback key off the SAME clock here, so
 * drawing and speech can never drift apart the way independent setTimeout
 * chains would.
 *
 * Driven by performance.now() diffing, not React state per frame — only
 * play/pause/speed changes trigger a re-render; the running elapsed value is
 * read on demand via getElapsedMs().
 */
import { useCallback, useEffect, useRef, useState } from "react";

export interface LessonClock {
  getElapsedMs: () => number;
  isPlaying: boolean;
  speed: number;
  play: () => void;
  pause: () => void;
  seekTo: (ms: number) => void;
  setSpeed: (speed: number) => void;
}

export function useLessonClock(onTick?: (elapsedMs: number) => void): LessonClock {
  const baseElapsedRef = useRef(0); // ms accumulated before the run currently in progress (or the whole elapsed time, if paused)
  const runStartRef = useRef<number | null>(null); // performance.now() when the current run started; null while paused
  const speedRef = useRef(1);
  const rafRef = useRef<number | null>(null);
  const onTickRef = useRef(onTick);
  onTickRef.current = onTick;

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeedState] = useState(1);

  const getElapsedMs = useCallback(() => {
    if (runStartRef.current == null) return baseElapsedRef.current;
    return baseElapsedRef.current + (performance.now() - runStartRef.current) * speedRef.current;
  }, []);

  const tick = useCallback(() => {
    onTickRef.current?.(getElapsedMs());
    rafRef.current = requestAnimationFrame(tick);
  }, [getElapsedMs]);

  const play = useCallback(() => {
    if (runStartRef.current != null) return;
    runStartRef.current = performance.now();
    setIsPlaying(true);
    rafRef.current = requestAnimationFrame(tick);
  }, [tick]);

  const pause = useCallback(() => {
    if (runStartRef.current != null) {
      baseElapsedRef.current = getElapsedMs();
      runStartRef.current = null;
    }
    if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    setIsPlaying(false);
  }, [getElapsedMs]);

  const seekTo = useCallback((ms: number) => {
    baseElapsedRef.current = Math.max(0, ms);
    if (runStartRef.current != null) runStartRef.current = performance.now();
  }, []);

  const setSpeed = useCallback(
    (s: number) => {
      baseElapsedRef.current = getElapsedMs();
      if (runStartRef.current != null) runStartRef.current = performance.now();
      speedRef.current = s;
      setSpeedState(s);
    },
    [getElapsedMs],
  );

  useEffect(() => {
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return { getElapsedMs, isPlaying, speed, play, pause, seekTo, setSpeed };
}

/**
 * Real animated whiteboard renderer — HTML5 Canvas, not a static image. Every
 * DrawAction is replayed against an externally-driven elapsed-time clock
 * (owned by the lesson player, see LessonPlayer.tsx) with genuine progressive
 * stroke/path animation: lines, shapes and paths draw themselves in over
 * their `duration`, text fades in. Coordinates live in a fixed 100x70
 * virtual unit space so authoring never depends on pixel sizes; the canvas
 * backing store is kept at that exact aspect ratio so circles stay circular.
 */
import { useEffect, useRef } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { uid } from "../lib";
import type { DrawAction } from "../types";

const VIRTUAL_W = 100;
const VIRTUAL_H = 70;

const COLOR_VAR: Record<NonNullable<DrawAction["color"]>, string> = {
  ink: "--ink",
  accent: "--accent-dark",
  green: "--green",
  amber: "--amber",
  red: "--red",
  gold: "--gold",
};

function resolveColor(name: DrawAction["color"] | undefined): string {
  if (typeof window === "undefined") return "#3a2c22";
  const varName = COLOR_VAR[name ?? "ink"];
  const v = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  return v ? `rgb(${v})` : "#3a2c22";
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

/** 0..1 draw progress for an action at a given elapsed ms within its section. */
function progressOf(a: DrawAction, elapsed: number): number {
  if (a.duration <= 0) return elapsed >= a.at ? 1 : 0;
  return clamp01((elapsed - a.at) / a.duration);
}

function drawAction(ctx: CanvasRenderingContext2D, a: DrawAction, t: number, scaleX: number, scaleY: number) {
  if (t <= 0) return;
  const px = (v: number) => v * scaleX;
  const py = (v: number) => v * scaleY;
  const color = resolveColor(a.color);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.5, scaleX * 0.35);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  switch (a.type) {
    case "line":
    case "connector": {
      const x1 = a.x ?? 0, y1 = a.y ?? 0, x2 = a.x2 ?? x1, y2 = a.y2 ?? y1;
      const ex = x1 + (x2 - x1) * t, ey = y1 + (y2 - y1) * t;
      ctx.save();
      if (a.type === "connector") ctx.setLineDash([px(1.2), px(0.8)]);
      ctx.beginPath();
      ctx.moveTo(px(x1), py(y1));
      ctx.lineTo(px(ex), py(ey));
      ctx.stroke();
      ctx.restore();
      break;
    }
    case "arrow": {
      const x1 = a.x ?? 0, y1 = a.y ?? 0, x2 = a.x2 ?? x1, y2 = a.y2 ?? y1;
      const ex = x1 + (x2 - x1) * t, ey = y1 + (y2 - y1) * t;
      ctx.beginPath();
      ctx.moveTo(px(x1), py(y1));
      ctx.lineTo(px(ex), py(ey));
      ctx.stroke();
      if (t > 0.92) {
        const angle = Math.atan2(py(ey) - py(y1), px(ex) - px(x1));
        const headLen = Math.max(8, scaleX * 2.2);
        ctx.beginPath();
        ctx.moveTo(px(ex), py(ey));
        ctx.lineTo(px(ex) - headLen * Math.cos(angle - Math.PI / 7), py(ey) - headLen * Math.sin(angle - Math.PI / 7));
        ctx.moveTo(px(ex), py(ey));
        ctx.lineTo(px(ex) - headLen * Math.cos(angle + Math.PI / 7), py(ey) - headLen * Math.sin(angle + Math.PI / 7));
        ctx.stroke();
      }
      break;
    }
    case "rect": {
      const x = a.x ?? 0, y = a.y ?? 0, w = (a.w ?? 10) * t, h = (a.h ?? 10) * t;
      if (a.fill) {
        ctx.save();
        ctx.globalAlpha = 0.18;
        ctx.fillRect(px(x), py(y), px(w), py(h));
        ctx.restore();
      }
      ctx.strokeRect(px(x), py(y), px(w), py(h));
      break;
    }
    case "circle": {
      const cx = a.x ?? 0, cy = a.y ?? 0, r = (a.r ?? 8) * scaleX;
      ctx.beginPath();
      ctx.arc(px(cx), py(cy), r, -Math.PI / 2, -Math.PI / 2 + t * Math.PI * 2);
      if (a.fill && t >= 1) {
        ctx.save();
        ctx.globalAlpha = 0.18;
        ctx.beginPath();
        ctx.arc(px(cx), py(cy), r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.stroke();
      break;
    }
    case "point": {
      const cx = a.x ?? 0, cy = a.y ?? 0, r = Math.max(1, (a.r ?? 1.2) * scaleX * t);
      ctx.beginPath();
      ctx.arc(px(cx), py(cy), r, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "polygon":
    case "path": {
      const pts = a.points ?? [];
      if (pts.length < 2) break;
      const closed = a.type === "polygon";
      const segCount = closed ? pts.length : pts.length - 1;
      const exact = t * segCount;
      ctx.beginPath();
      ctx.moveTo(px(pts[0].x), py(pts[0].y));
      for (let i = 0; i < Math.floor(exact); i++) {
        const next = pts[(i + 1) % pts.length];
        ctx.lineTo(px(next.x), py(next.y));
      }
      const frac = exact - Math.floor(exact);
      if (frac > 0) {
        const from = pts[Math.floor(exact) % pts.length];
        const to = pts[(Math.floor(exact) + 1) % pts.length];
        ctx.lineTo(px(from.x + (to.x - from.x) * frac), py(from.y + (to.y - from.y) * frac));
      }
      if (a.fill && closed && t >= 1) {
        ctx.save();
        ctx.globalAlpha = 0.18;
        ctx.fill();
        ctx.restore();
      }
      ctx.stroke();
      break;
    }
    case "axes": {
      const x = a.x ?? 10, y = a.y ?? 10, fullW = a.w ?? 70, fullH = a.h ?? 60;
      const baseY = y + fullH;
      ctx.beginPath();
      ctx.moveTo(px(x), py(baseY));
      ctx.lineTo(px(x), py(baseY - fullH * t));
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px(x), py(baseY));
      ctx.lineTo(px(x + fullW * t), py(baseY));
      ctx.stroke();
      break;
    }
    case "highlight": {
      const x = a.x ?? 0, y = a.y ?? 0, w = a.w ?? 10, h = a.h ?? 10;
      ctx.save();
      ctx.globalAlpha = 0.25 * t;
      ctx.fillStyle = resolveColor(a.color ?? "gold");
      ctx.fillRect(px(x), py(y), px(w), py(h));
      ctx.restore();
      break;
    }
    case "text":
    case "equation":
    case "label": {
      const size = a.fontSize ?? (a.type === "equation" ? 4.2 : 3.2);
      ctx.save();
      ctx.globalAlpha = clamp01(t * 2.5);
      ctx.font = `600 ${px(size)}px ${a.type === "equation" ? "ui-monospace, monospace" : "Inter, sans-serif"}`;
      ctx.textBaseline = "top";
      ctx.fillText(a.text ?? "", px(a.x ?? 0), py(a.y ?? 0));
      ctx.restore();
      break;
    }
  }
}

export function Whiteboard({
  actions,
  getElapsedMs,
  annotations,
  onAddAnnotation,
  drawMode,
  className,
}: {
  actions: DrawAction[];
  getElapsedMs: () => number;
  annotations?: DrawAction[];
  onAddAnnotation?: (a: DrawAction) => void;
  drawMode?: boolean;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | undefined>(undefined);
  const actionsRef = useRef(actions);
  actionsRef.current = actions;
  const annotationsRef = useRef(annotations ?? []);
  annotationsRef.current = annotations ?? [];
  const sizeRef = useRef({ w: 0, h: 0 });
  const currentStroke = useRef<{ x: number; y: number }[] | null>(null);

  useEffect(() => {
    function resize() {
      const canvas = canvasRef.current, container = containerRef.current;
      if (!canvas || !container) return;
      const dpr = window.devicePixelRatio || 1;
      const rect = container.getBoundingClientRect();
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      sizeRef.current = { w: canvas.width, h: canvas.height };
    }
    resize();
    const ro = new ResizeObserver(resize);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    function render() {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) {
        rafRef.current = requestAnimationFrame(render);
        return;
      }
      const { w, h } = sizeRef.current;
      ctx.clearRect(0, 0, w, h);
      const scaleX = w / VIRTUAL_W;
      const scaleY = h / VIRTUAL_H;
      const elapsed = getElapsedMs();
      for (const a of actionsRef.current) drawAction(ctx, a, progressOf(a, elapsed), scaleX, scaleY);
      for (const a of annotationsRef.current) drawAction(ctx, a, 1, scaleX, scaleY);
      if (currentStroke.current && currentStroke.current.length > 1) {
        drawAction(ctx, { id: "draft", type: "path", at: 0, duration: 0, points: currentStroke.current, color: "accent" }, 1, scaleX, scaleY);
      }
      rafRef.current = requestAnimationFrame(render);
    }
    rafRef.current = requestAnimationFrame(render);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [getElapsedMs]);

  function toVirtual(clientX: number, clientY: number): { x: number; y: number } {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: ((clientX - rect.left) / rect.width) * VIRTUAL_W, y: ((clientY - rect.top) / rect.height) * VIRTUAL_H };
  }

  function handlePointerDown(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (!drawMode) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    currentStroke.current = [toVirtual(e.clientX, e.clientY)];
  }
  function handlePointerMove(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (!drawMode || !currentStroke.current) return;
    currentStroke.current.push(toVirtual(e.clientX, e.clientY));
  }
  function handlePointerUp() {
    if (!drawMode || !currentStroke.current) return;
    if (currentStroke.current.length > 1) {
      onAddAnnotation?.({ id: uid(), type: "path", at: 0, duration: 0, points: currentStroke.current, color: "accent" });
    }
    currentStroke.current = null;
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden rounded-2xl border border-line/60 bg-surface shadow-card ${className ?? ""}`}
      style={{ aspectRatio: `${VIRTUAL_W} / ${VIRTUAL_H}` }}
    >
      <canvas
        ref={canvasRef}
        className={`h-full w-full touch-none ${drawMode ? "cursor-crosshair" : ""}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      />
    </div>
  );
}

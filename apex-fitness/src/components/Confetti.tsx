import { useMemo } from "react";
import { useApp } from "../store";

/** A short burst of falling pieces for milestones. Skipped when motion is reduced. */
export default function Confetti({ pieces = 28 }: { pieces?: number }) {
  const reduce = useApp((s) => s.reduceMotion) || (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  const items = useMemo(
    () =>
      Array.from({ length: pieces }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.5,
        dur: 1.8 + Math.random() * 1.4,
        size: 5 + Math.random() * 5,
        drift: (Math.random() - 0.5) * 120,
        tone: ["rgb(var(--luna))", "rgb(var(--luna-light))", "#e6dcc8", "#9fd3b4"][i % 4],
      })),
    [pieces],
  );
  if (reduce) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden" aria-hidden="true">
      {items.map((p, i) => (
        <span
          key={i}
          className="absolute -top-3 block rounded-[2px]"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 1.6,
            background: p.tone,
            animation: `confetti ${p.dur}s ease-in ${p.delay}s both`,
            ["--drift" as string]: `${p.drift}px`,
          }}
        />
      ))}
    </div>
  );
}

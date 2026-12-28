import { useEffect, useId, useState } from "react";

/** Circular progress. Fills in on first show; with reduced motion the global rule makes it instant. */
export function ProgressRing({ value, size = 84, label }: { value: number; size?: number; label: string }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value));
  const [shown, setShown] = useState(0);
  const gid = useId();
  useEffect(() => {
    const t = requestAnimationFrame(() => setShown(pct));
    return () => cancelAnimationFrame(t);
  }, [pct]);
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" role="img" aria-label={label}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--ring-from, var(--accent))" />
          <stop offset="1" stopColor="var(--ring-to, var(--accent))" />
        </linearGradient>
      </defs>
      <circle cx="40" cy="40" r={r} fill="none" stroke="var(--glass-edge)" strokeWidth="7" />
      <circle
        cx="40" cy="40" r={r} fill="none" stroke={`url(#${gid})`} strokeWidth="7" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - shown)} transform="rotate(-90 40 40)"
        style={{ transition: "stroke-dashoffset 900ms cubic-bezier(0.22, 1, 0.36, 1)" }}
      />
      <text x="40" y="46" textAnchor="middle" className="ring-label" fontSize="17" fontWeight="600" fill="var(--text)">
        {Math.round(pct * 100)}%
      </text>
    </svg>
  );
}

export function ProgressRing({ value, size = 84, label }: { value: number; size?: number; label: string }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value));
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" role="img" aria-label={label}>
      <circle cx="40" cy="40" r={r} fill="none" stroke="var(--glass-edge)" strokeWidth="7" />
      <circle
        cx="40" cy="40" r={r} fill="none" stroke="var(--accent)" strokeWidth="7" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - pct)} transform="rotate(-90 40 40)"
        style={{ transition: "stroke-dashoffset var(--dur-slow) var(--ease)" }}
      />
      <text x="40" y="45" textAnchor="middle" className="ring-label" fontSize="16" fill="var(--text)">
        {Math.round(pct * 100)}%
      </text>
    </svg>
  );
}

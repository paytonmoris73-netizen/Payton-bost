export function ProgressRing({
  value,
  size = 72,
  stroke = 8,
  label,
  sublabel,
  color = "accent",
}: {
  value: number; // 0-100
  size?: number;
  stroke?: number;
  label?: string;
  sublabel?: string;
  color?: "accent" | "green" | "amber";
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, value));
  const offset = c - (clamped / 100) * c;
  const strokeColor = color === "green" ? "rgb(var(--green))" : color === "amber" ? "rgb(var(--amber))" : "rgb(var(--accent))";
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="ring-progress">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(var(--surface-2))" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={strokeColor}
          strokeWidth={stroke}
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset .6s var(--ease-out, ease-out)" }}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        {label && <span className="font-display text-base font-bold leading-none text-ink">{label}</span>}
        {sublabel && <span className="mt-0.5 text-[10px] font-semibold text-ink-faint">{sublabel}</span>}
      </div>
    </div>
  );
}

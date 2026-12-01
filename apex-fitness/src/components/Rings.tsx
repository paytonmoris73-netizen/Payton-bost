interface RingSpec {
  value: number;
  max: number;
  color: string;
  label: string;
}

/** Three concentric activity rings. */
export default function Rings({ rings, size = 132 }: { rings: RingSpec[]; size?: number }) {
  const stroke = 9;
  const gap = 4;
  return (
    <svg width={size} height={size} role="img" aria-label={rings.map((r) => `${r.label} ${r.value} of ${r.max}`).join(", ")} className="shrink-0 -rotate-90">
      {rings.map((r, i) => {
        const radius = size / 2 - stroke / 2 - 2 - i * (stroke + gap);
        const c = 2 * Math.PI * radius;
        const pct = r.max > 0 ? Math.min(1, r.value / r.max) : 0;
        return (
          <g key={r.label}>
            <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={stroke} />
            {pct > 0 && (
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={c}
                strokeDashoffset={c * (1 - pct)}
                style={{ stroke: r.color, transition: "stroke-dashoffset 0.7s ease" }}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}

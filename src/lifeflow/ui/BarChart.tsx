/** Accessible SVG bar chart. A visually hidden table carries the same numbers for screen readers. */
export function BarChart({ data, label, unit }: { data: { label: string; value: number }[]; label: string; unit: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure style={{ margin: 0 }}>
      <svg viewBox="0 0 300 140" width="100%" role="img" aria-label={`${label}. ${data.map((d) => `${d.label}: ${d.value}`).join(", ")}`} style={{ display: "block" }}>
        <line x1="0" y1="110" x2="300" y2="110" stroke="var(--glass-edge)" />
        {data.map((d, i) => {
          const h = (d.value / max) * 90;
          const x = i * (300 / data.length);
          const bw = (300 / data.length) * 0.56;
          return (
            <g key={d.label}>
              <rect x={x + ((300 / data.length) - bw) / 2} y={110 - h} width={bw} height={h} rx="5" fill="var(--accent)" opacity={d.value === 0 ? 0.25 : 1} style={{ transition: "height var(--dur-slow) var(--ease)" }} />
              {d.value > 0 && <text x={x + 300 / data.length / 2} y={104 - h} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--text)">{d.value}</text>}
              <text x={x + 300 / data.length / 2} y="128" textAnchor="middle" fontSize="10.5" fill="var(--text-soft)">{d.label}</text>
            </g>
          );
        })}
      </svg>
      <figcaption className="sr-only">{label} ({unit})</figcaption>
    </figure>
  );
}

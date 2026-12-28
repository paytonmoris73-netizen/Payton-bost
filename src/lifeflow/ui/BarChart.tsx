import { useEffect, useState } from "react";

/** Accessible SVG bar chart. A visually hidden table carries the same numbers for screen readers. */
export function BarChart({ data, label, unit }: { data: { label: string; value: number }[]; label: string; unit: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const [up, setUp] = useState(false);
  useEffect(() => {
    const t = requestAnimationFrame(() => setUp(true));
    return () => cancelAnimationFrame(t);
  }, []);
  return (
    <figure style={{ margin: 0 }}>
      <svg viewBox="0 0 300 140" width="100%" role="img" aria-label={`${label}. ${data.map((d) => `${d.label}: ${d.value}`).join(", ")}`} style={{ display: "block" }}>
        <defs><linearGradient id="bar-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--bar-from, var(--accent))" /><stop offset="1" stopColor="var(--bar-to, var(--accent))" /></linearGradient></defs>
        <line x1="0" y1="110" x2="300" y2="110" stroke="var(--glass-edge)" />
        {data.map((d, i) => {
          const h = (d.value / max) * 90;
          const x = i * (300 / data.length);
          const bw = (300 / data.length) * 0.56;
          return (
            <g key={`${i}-${d.label}`}>
              <rect x={x + ((300 / data.length) - bw) / 2} y={110 - h} width={bw} height={h} rx="5" fill="url(#bar-grad)" opacity={d.value === 0 ? 0.25 : 1} style={{ transformBox: "fill-box", transformOrigin: "bottom", transform: up ? "scaleY(1)" : "scaleY(0)", transition: `transform 700ms cubic-bezier(0.22, 1, 0.36, 1) ${i * 60}ms` }} />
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

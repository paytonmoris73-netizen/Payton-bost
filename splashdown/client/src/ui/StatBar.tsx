export function StatBar({ label, value, max = 100, color = '#4fe3ff' }: { label: string; value: number; max?: number; color?: string }) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, opacity: 0.8, marginBottom: 3 }}>
        <span style={{ letterSpacing: '0.06em' }}>{label.toUpperCase()}</span>
        <span>{Math.round(value)}</span>
      </div>
      <div style={{ height: 6, borderRadius: 4, background: 'rgba(10,20,35,0.5)', overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color, transition: 'width 0.3s ease', borderRadius: 4 }} />
      </div>
    </div>
  );
}

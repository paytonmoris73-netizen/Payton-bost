interface StatusDotProps {
  status: 'healthy' | 'warning' | 'critical' | 'offline' | 'ok' | 'error';
  size?: number;
  pulse?: boolean;
}

const statusColors: Record<string, string> = {
  healthy: 'var(--color-success)',
  ok: 'var(--color-success)',
  warning: 'var(--color-warning)',
  critical: 'var(--color-danger)',
  error: 'var(--color-danger)',
  offline: 'var(--color-muted)',
};

export function StatusDot({ status, size = 8, pulse = false }: StatusDotProps) {
  const color = statusColors[status] || 'var(--color-muted)';
  return (
    <span style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
      <span style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: color,
        display: 'inline-block',
      }} />
      {pulse && (status === 'critical' || status === 'error') && (
        <span style={{
          position: 'absolute',
          width: size + 6,
          height: size + 6,
          borderRadius: '50%',
          background: color,
          opacity: 0.3,
          animation: 'pulse 2s ease-in-out infinite',
        }} />
      )}
      {pulse && <style>{`@keyframes pulse { 0%, 100% { transform: scale(1); opacity: 0.3; } 50% { transform: scale(1.5); opacity: 0; } }`}</style>}
    </span>
  );
}

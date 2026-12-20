import { ReactNode } from 'react';

interface BadgeProps {
  children: ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'muted' | 'primary';
  size?: 'sm' | 'md';
}

const variantStyles: Record<string, React.CSSProperties> = {
  default: { background: 'var(--glass-bg)', color: 'var(--color-text-secondary)', border: '1px solid var(--glass-border)' },
  success: { background: 'var(--color-success-muted)', color: 'var(--color-success)' },
  warning: { background: 'var(--color-warning-muted)', color: 'var(--color-warning)' },
  danger: { background: 'var(--color-danger-muted)', color: 'var(--color-danger)' },
  info: { background: 'var(--color-info-muted)', color: 'var(--color-info)' },
  muted: { background: 'rgba(255,255,255,0.05)', color: 'var(--color-text-tertiary)' },
  primary: { background: 'var(--color-primary-muted)', color: 'var(--color-primary)' },
};

export function Badge({ children, variant = 'default', size = 'sm' }: BadgeProps) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: size === 'sm' ? '2px 8px' : '4px 12px',
        fontSize: size === 'sm' ? '11px' : '12px',
        fontWeight: 600,
        borderRadius: 'var(--radius-full)',
        letterSpacing: '0.02em',
        textTransform: 'uppercase',
        lineHeight: 1.4,
        ...variantStyles[variant],
      }}
    >
      {children}
    </span>
  );
}

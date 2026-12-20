import { ReactNode, CSSProperties } from 'react';

interface CardProps {
  children: ReactNode;
  style?: CSSProperties;
  className?: string;
  onClick?: () => void;
  hoverable?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const paddings = {
  none: '0',
  sm: '16px',
  md: '24px',
  lg: '32px',
};

export function Card({ children, style, className, onClick, hoverable = false, padding = 'md' }: CardProps) {
  return (
    <div
      className={className}
      onClick={onClick}
      style={{
        background: 'var(--glass-bg)',
        backdropFilter: 'var(--glass-blur)',
        WebkitBackdropFilter: 'var(--glass-blur)',
        border: '1px solid var(--glass-border)',
        borderRadius: 'var(--radius-lg)',
        padding: paddings[padding],
        transition: 'all var(--transition-fast)',
        cursor: onClick || hoverable ? 'pointer' : undefined,
        ...style,
      }}
      onMouseEnter={e => {
        if (hoverable || onClick) {
          (e.currentTarget as HTMLElement).style.background = 'var(--glass-bg-hover)';
          (e.currentTarget as HTMLElement).style.borderColor = 'var(--glass-border-hover)';
        }
      }}
      onMouseLeave={e => {
        if (hoverable || onClick) {
          (e.currentTarget as HTMLElement).style.background = 'var(--glass-bg)';
          (e.currentTarget as HTMLElement).style.borderColor = 'var(--glass-border)';
        }
      }}
    >
      {children}
    </div>
  );
}

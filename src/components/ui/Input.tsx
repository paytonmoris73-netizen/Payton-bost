import { InputHTMLAttributes, ReactNode } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: ReactNode;
  helperText?: string;
}

export function Input({ label, error, icon, helperText, style, ...props }: InputProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      {label && (
        <label style={{ fontSize: '13px', fontWeight: 500, color: 'var(--color-text-secondary)' }}>
          {label}
        </label>
      )}
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
        {icon && (
          <span style={{ position: 'absolute', left: '12px', color: 'var(--color-text-tertiary)', display: 'flex' }}>
            {icon}
          </span>
        )}
        <input
          style={{
            width: '100%',
            height: '40px',
            padding: icon ? '0 14px 0 40px' : '0 14px',
            background: 'rgba(255,255,255,0.04)',
            border: `1px solid ${error ? 'var(--color-danger)' : 'var(--glass-border)'}`,
            borderRadius: 'var(--radius-md)',
            color: 'var(--color-text)',
            fontSize: '14px',
            transition: 'border-color var(--transition-fast)',
            outline: 'none',
            ...style,
          }}
          onFocus={e => { e.currentTarget.style.borderColor = error ? 'var(--color-danger)' : 'var(--color-primary)'; }}
          onBlur={e => { e.currentTarget.style.borderColor = error ? 'var(--color-danger)' : 'var(--glass-border)'; }}
          {...props}
        />
      </div>
      {error && <span style={{ fontSize: '12px', color: 'var(--color-danger)' }}>{error}</span>}
      {helperText && !error && <span style={{ fontSize: '12px', color: 'var(--color-text-tertiary)' }}>{helperText}</span>}
    </div>
  );
}

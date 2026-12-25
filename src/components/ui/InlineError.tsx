import { AlertTriangle, X } from 'lucide-react';

interface InlineErrorProps {
  message: string;
  onDismiss?: () => void;
}

/** A small banner that tells the user an action failed, instead of failing silently. */
export function InlineError({ message, onDismiss }: InlineErrorProps) {
  if (!message) return null;
  return (
    <div
      role="alert"
      style={{
        display: 'flex', alignItems: 'center', gap: '10px',
        padding: '10px 14px', marginBottom: '16px',
        borderRadius: 'var(--radius-md)',
        background: 'var(--color-danger-muted)',
        border: '1px solid rgba(248, 113, 113, 0.3)',
        color: 'var(--color-danger)', fontSize: '13px',
      }}
    >
      <AlertTriangle size={16} style={{ flexShrink: 0 }} />
      <span style={{ flex: 1, color: 'var(--color-text)' }}>{message}</span>
      {onDismiss && (
        <button onClick={onDismiss} aria-label="Dismiss error" style={{ color: 'var(--color-text-secondary)', display: 'flex' }}>
          <X size={14} />
        </button>
      )}
    </div>
  );
}

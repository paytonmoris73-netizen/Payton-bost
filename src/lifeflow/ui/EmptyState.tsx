import type { ReactNode } from "react";

export function EmptyState({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="empty">
      <svg className="art" viewBox="0 0 72 72" fill="none" aria-hidden="true">
        <circle cx="36" cy="30" r="12" fill="currentColor" opacity="0.25" />
        <path d="M6 54c10-12 20-12 30-4s20 6 30-6v22H6z" fill="currentColor" opacity="0.35" />
        <path d="M6 62c12-6 22-4 30 0s18 4 30-2v10H6z" fill="currentColor" opacity="0.6" />
      </svg>
      <h3>{title}</h3>
      <p>{children}</p>
      {actions && <div className="actions-row">{actions}</div>}
    </div>
  );
}

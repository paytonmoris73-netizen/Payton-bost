import { useEffect, type ReactNode } from "react";
import { Icon } from "./Icon";

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title?: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 p-0 animate-fade-in sm:items-center sm:p-4" onClick={onClose}>
      <div
        className={`w-full ${wide ? "sm:max-w-xl" : "sm:max-w-sm"} max-h-[88vh] overflow-y-auto rounded-t-3xl bg-surface p-5 shadow-float animate-fade-up sm:rounded-3xl`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="mb-3 flex items-center justify-between">
          {title && <h2 className="font-display text-lg font-bold text-ink">{title}</h2>}
          <button onClick={onClose} className="icon-btn ml-auto" aria-label="Close">
            <Icon name="x" size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import { motionReduced } from "../perf";
import { useConfirm, useToasts } from "../ui";
import Icon from "./Icon";

/** App-level confirm dialog: non-blocking replacement for window.confirm (timers keep running behind it). */
export function ConfirmHost() {
  const req = useConfirm((s) => s.req);
  const [leaving, setLeaving] = useState(false);
  const ok = useRef<HTMLButtonElement>(null);
  const prev = useRef<HTMLElement | null>(null);

  // Remember what had focus when a request opens; restore it afterwards.
  useEffect(() => {
    if (!req) return;
    setLeaving(false);
    prev.current = document.activeElement as HTMLElement | null;
    ok.current?.focus({ preventScroll: true });
    return () => prev.current?.focus?.({ preventScroll: true });
  }, [req]);

  if (!req) return null;

  const answer = (v: boolean) => {
    if (leaving) return;
    const done = () => {
      useConfirm.setState({ req: null });
      req.resolve(v);
    };
    if (motionReduced()) return done();
    setLeaving(true);
    window.setTimeout(done, 140);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      answer(false);
    } else if (e.key === "Tab") {
      const b = [...e.currentTarget.querySelectorAll<HTMLElement>("button")];
      const i = b.indexOf(document.activeElement as HTMLElement);
      e.preventDefault();
      b[(i + (e.shiftKey ? b.length - 1 : 1)) % b.length].focus();
    }
  };

  return (
    <div className={`scrim ${leaving ? "scrim-out" : "scrim-in"} fixed inset-0 z-[80] flex items-center justify-center p-6`} onClick={() => answer(false)} onKeyDown={onKey}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="cf-title"
        aria-describedby={req.message ? "cf-msg" : undefined}
        className={`glass-bar ${leaving ? "scrim-out" : "dialog-in"} w-full max-w-[340px] rounded-3xl p-6`}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="cf-title" className="display text-[26px]">{req.title}</h3>
        {req.message && <p id="cf-msg" className="mt-2 text-sm leading-relaxed text-white/60">{req.message}</p>}
        <div className="mt-6 flex gap-3">
          <button className="btn-ghost flex-1" onClick={() => answer(false)}>{req.cancel ?? "Cancel"}</button>
          <button ref={ok} className={req.danger ? "btn-ghost flex-1 !border-[#e3b5a4]/50 !text-[#f0c9ba]" : "btn-primary flex-1"} onClick={() => answer(true)}>
            {req.confirm ?? "Confirm"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Toasts: polite live region; dismissible; pauses nothing and blocks nothing. */
export function Toasts() {
  const toasts = useToasts((s) => s.toasts);
  const dismiss = useToasts((s) => s.dismiss);

  // Offline / back-online notices (listeners are removed on unmount).
  useEffect(() => {
    const push = useToasts.getState().push;
    const off = () => push({ text: "You're offline. Everything still works; the Coach switches to offline mode.", tone: "info" }, 5000);
    const on = () => push({ text: "Back online.", tone: "success" }, 2500);
    window.addEventListener("offline", off);
    window.addEventListener("online", on);
    return () => {
      window.removeEventListener("offline", off);
      window.removeEventListener("online", on);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.75rem)] z-[90] flex flex-col items-center gap-2 px-4 lg:pl-[calc(var(--rail-w)+1rem)]" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`toast-in glass-bar pointer-events-auto flex max-w-[400px] items-center gap-3 rounded-2xl px-4 py-3 text-sm ${
            t.tone === "error" ? "!border-[#e3b5a4]/40" : t.tone === "success" ? "!border-[#9fd3b4]/35" : ""
          }`}
        >
          <span className="flex-1 leading-snug">{t.text}</span>
          {t.action && (
            <button
              className="shrink-0 text-xs font-medium text-luna-light underline"
              onClick={() => {
                dismiss(t.id);
                t.action!.run();
              }}
            >
              {t.action.label}
            </button>
          )}
          <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="shrink-0 p-1 text-white/40">
            <Icon name="x" size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

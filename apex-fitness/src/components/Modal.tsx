import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { motionReduced } from "../perf";
import Icon from "./Icon";

interface Props {
  title: string;
  onClose: () => void;
  /** While true the sheet ignores backdrop / Escape / close-button (e.g. a payment in flight). */
  locked?: boolean;
  children: ReactNode;
}

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
const EXIT_MS = 190;

/**
 * Bottom sheet (centred dialog on wide screens). Animates in and out, traps focus, closes on
 * backdrop / Escape, locks page scroll while open and restores focus when it closes.
 * The caller's `onClose` runs after the exit animation; a second close request is ignored.
 */
export default function Modal({ title, onClose, locked, children }: Props) {
  const lockedRef = useRef(locked);
  lockedRef.current = locked;
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const sheet = useRef<HTMLDivElement>(null);
  const [leaving, setLeaving] = useState(false);
  const leavingRef = useRef(false);
  const timer = useRef(0);

  const close = useCallback(() => {
    if (leavingRef.current || lockedRef.current) return;
    leavingRef.current = true;
    if (motionReduced()) return closeRef.current();
    setLeaving(true);
    timer.current = window.setTimeout(() => closeRef.current(), EXIT_MS);
  }, []);

  useEffect(() => {
    const el = sheet.current;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
      } else if (e.key === "Tab" && el) {
        const items = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((n) => n.offsetParent !== null);
        if (items.length === 0) return e.preventDefault();
        const first = items[0];
        const lastEl = items[items.length - 1];
        const active = document.activeElement;
        if (e.shiftKey && (active === first || active === el)) (e.preventDefault(), lastEl.focus());
        else if (!e.shiftKey && active === lastEl) (e.preventDefault(), first.focus());
      }
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const prevFocus = document.activeElement as HTMLElement | null;
    el?.focus({ preventScroll: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      clearTimeout(timer.current);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.({ preventScroll: true });
    };
  }, [close]);

  return (
    <div className={`scrim ${leaving ? "scrim-out" : "scrim-in"} fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6`} onClick={close}>
      <div
        ref={sheet}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`glass-bar ${leaving ? "sheet-out" : "sheet-in"} max-h-[88dvh] w-full max-w-[430px] overflow-y-auto overscroll-contain rounded-t-3xl p-5 pb-[calc(env(safe-area-inset-bottom)+2rem)] outline-none md:max-w-[480px] md:rounded-3xl md:pb-6`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto -mt-2 mb-3 h-1 w-10 rounded-full bg-white/20 md:hidden" aria-hidden="true" />
        <div className="mb-4 flex items-center justify-between">
          <h3 className="display text-[28px]">{title}</h3>
          <button onClick={close} aria-label="Close" className="btn-ghost !min-h-[40px] p-2.5">
            <Icon name="x" size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

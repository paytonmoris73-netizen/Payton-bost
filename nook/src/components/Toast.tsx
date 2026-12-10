import { useEffect, useState } from "react";
import { Icon } from "./Icon";

type ToastKind = "info" | "success" | "error";
interface ToastItem {
  id: number;
  text: string;
  kind: ToastKind;
}

let push: ((t: ToastItem) => void) | null = null;
let counter = 0;

export function notify(text: string, kind: ToastKind = "info") {
  push?.({ id: ++counter, text, kind });
}

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    push = (t) => {
      setItems((prev) => [...prev, t]);
      setTimeout(() => setItems((prev) => prev.filter((x) => x.id !== t.id)), 3200);
    };
    return () => {
      push = null;
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-4">
      {items.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex max-w-sm items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold shadow-glass-float backdrop-blur-2xl backdrop-saturate-150 border border-white/10 animate-bubble ${
            t.kind === "success" ? "bg-green/90 text-on-accent" : t.kind === "error" ? "bg-red/90 text-on-accent" : "bg-ink/90 text-bg"
          }`}
        >
          {t.kind === "success" && <Icon name="check" size={16} />}
          {t.kind === "error" && <Icon name="alert" size={16} />}
          {t.text}
        </div>
      ))}
    </div>
  );
}

import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

export function EmptyState({ icon, title, body, action }: { icon: IconName; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line px-6 py-10 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-full bg-accent-soft text-accent-dark">
        <Icon name={icon} size={26} />
      </span>
      <h3 className="font-display text-base font-bold text-ink">{title}</h3>
      <p className="max-w-xs text-sm text-ink-soft">{body}</p>
      {action}
    </div>
  );
}

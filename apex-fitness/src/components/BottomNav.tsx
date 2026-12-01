import { memo } from "react";
import Icon from "./Icon";
import { useNav } from "../store";
import { preloadTab } from "../lazy";
import type { Tab } from "../types";

const ITEMS: { tab: Tab; label: string; icon: string }[] = [
  { tab: "home", label: "Today", icon: "home" },
  { tab: "workouts", label: "Train", icon: "dumbbell" },
  { tab: "nutrition", label: "Nutrition", icon: "apple" },
  { tab: "community", label: "Social", icon: "users" },
  { tab: "coach", label: "Coach", icon: "message" },
  { tab: "profile", label: "Profile", icon: "user" },
];

/** Bottom bar on phones and tablets; a slim side rail from 1024px up. */
function BottomNav() {
  const tab = useNav((s) => s.tab);
  const go = useNav((s) => s.go);
  return (
    <nav
      aria-label="Main"
      className="glass-bar fixed bottom-0 left-0 right-0 z-40 !border-x-0 !border-b-0 pb-[env(safe-area-inset-bottom)] lg:inset-y-0 lg:right-auto lg:w-[var(--rail-w)] lg:!border-b-0 lg:!border-l-0 lg:!border-t-0 lg:pb-0"
    >
      <ul className="mx-auto flex max-w-[640px] lg:h-full lg:max-w-none lg:flex-col lg:items-stretch lg:justify-center lg:gap-2">
        {ITEMS.map((it) => {
          const active = tab === it.tab;
          return (
            <li key={it.tab} className="flex-1 lg:flex-none">
              <button
                onClick={() => go(it.tab)}
                onPointerEnter={() => preloadTab(it.tab)}
                onTouchStart={() => preloadTab(it.tab)}
                aria-current={active ? "page" : undefined}
                className={`nav-btn group relative flex w-full flex-col items-center gap-1.5 pb-2.5 pt-3 text-[9px] font-medium uppercase tracking-[0.08em] lg:py-4 lg:text-[10px] ${
                  active ? "text-[#f3eee6]" : "text-white/40 hover:text-white/70"
                }`}
              >
                <span className="nav-icon">
                  <Icon name={it.icon} size={20} strokeWidth={active ? 1.8 : 1.5} />
                </span>
                {it.label}
                <span className={`h-[3px] w-[3px] rounded-full ${active ? "bg-luna" : "bg-transparent"}`} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
export default memo(BottomNav);

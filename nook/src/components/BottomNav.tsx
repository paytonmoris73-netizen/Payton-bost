import { NavLink } from "react-router-dom";
import { Icon } from "./Icon";
import type { IconName } from "./Icon";

const TABS: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: "/", label: "Home", icon: "home", end: true },
  { to: "/learn", label: "Learn", icon: "sparkle" },
  { to: "/scan", label: "Scan", icon: "scan-line" },
  { to: "/planner", label: "Planner", icon: "calendar" },
  { to: "/profile", label: "Profile", icon: "user" },
];

export function BottomNav() {
  return (
    <nav
      className="glass-nav fixed inset-x-2 bottom-2 z-40 mx-auto flex max-w-lg items-stretch rounded-[1.6rem] px-1 pb-[max(0.3rem,env(safe-area-inset-bottom))] pt-1.5 md:hidden"
      aria-label="Primary"
    >
      {TABS.map((t) => (
        <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => `nav-item press ${isActive ? "nav-item-active" : ""}`}>
          {({ isActive }) => (
            <>
              <span
                className={`grid h-8 w-12 place-items-center rounded-full transition-all duration-300 ${
                  isActive ? "scale-105 bg-accent shadow-glass-sm text-on-accent animate-bubble" : "text-ink-faint"
                }`}
                style={{ transitionTimingFunction: "var(--ease-glass)" }}
              >
                <Icon name={t.icon} size={20} />
              </span>
              {t.label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

export function DesktopSidebar() {
  return (
    <nav className="glass-nav sticky top-3 ml-3 hidden h-[calc(100dvh-1.5rem)] w-60 shrink-0 flex-col gap-1 rounded-[1.75rem] px-3 py-6 md:flex">
      <div className="mb-6 px-2">
        <span className="font-display text-2xl font-bold text-ink">Nook</span>
      </div>
      <div className="flex flex-col gap-1">
        {TABS.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.end}
            className={({ isActive }) =>
              `flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-all duration-300 ${
                isActive ? "bg-accent-soft text-accent-dark shadow-glass-sm" : "text-ink-soft hover:bg-surface-2/50 hover:text-ink"
              }`
            }
            style={{ transitionTimingFunction: "var(--ease-glass)" }}
          >
            <Icon name={t.icon} size={19} />
            {t.label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

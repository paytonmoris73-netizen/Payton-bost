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
      className="fixed inset-x-0 bottom-0 z-40 mx-auto flex max-w-lg items-stretch border-t border-line bg-surface/95 px-1 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-sm md:hidden"
      aria-label="Primary"
    >
      {TABS.map((t) => (
        <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => `nav-item press ${isActive ? "nav-item-active" : ""}`}>
          {({ isActive }) => (
            <>
              <span className={`grid h-8 w-12 place-items-center rounded-full transition-colors ${isActive ? "bg-accent-soft" : ""}`}>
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
    <nav className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col gap-1 border-r border-line bg-surface px-3 py-6 md:flex">
      <div className="mb-6 px-2">
        <span className="font-display text-2xl font-bold text-ink">Nook</span>
      </div>
      {TABS.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          end={t.end}
          className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${isActive ? "bg-accent-soft text-accent-dark" : "text-ink-soft hover:bg-surface-2"}`}
        >
          <Icon name={t.icon} size={19} />
          {t.label}
        </NavLink>
      ))}
    </nav>
  );
}

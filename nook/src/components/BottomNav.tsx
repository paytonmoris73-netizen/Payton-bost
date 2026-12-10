import { NavLink, useLocation } from "react-router-dom";
import { Icon } from "./Icon";
import type { IconName } from "./Icon";

const TABS: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: "/", label: "Home", icon: "home", end: true },
  { to: "/learn", label: "Learn", icon: "sparkle" },
  { to: "/scan", label: "Scan", icon: "scan-line" },
  { to: "/planner", label: "Planner", icon: "calendar" },
  { to: "/profile", label: "Profile", icon: "user" },
];

function activeIndex(pathname: string) {
  // Longest-prefix match, mirroring NavLink's own end/non-end matching so the
  // sliding indicator always lands on the tab that's actually highlighted.
  let best = 0;
  let bestLen = -1;
  TABS.forEach((t, i) => {
    const matches = t.end ? pathname === t.to : pathname === t.to || pathname.startsWith(t.to + "/") || pathname.startsWith(t.to);
    if (matches && t.to.length > bestLen) {
      best = i;
      bestLen = t.to.length;
    }
  });
  return best;
}

export function BottomNav() {
  const { pathname } = useLocation();
  const idx = activeIndex(pathname);

  return (
    <nav
      className="glass-nav fixed inset-x-2 bottom-2 z-40 mx-auto flex max-w-lg items-stretch rounded-[1.6rem] px-1 pb-[max(0.3rem,env(safe-area-inset-bottom))] pt-1.5 md:hidden"
      aria-label="Primary"
    >
      <span
        className="pointer-events-none absolute inset-y-1.5 rounded-2xl bg-accent-soft/70 transition-transform duration-300"
        style={{ width: `${100 / TABS.length}%`, transform: `translateX(${idx * 100}%)`, transitionTimingFunction: "var(--ease-glass)" }}
        aria-hidden="true"
      />
      {TABS.map((t) => (
        <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => `nav-item press z-10 ${isActive ? "nav-item-active" : ""}`}>
          {({ isActive }) => (
            <>
              <span
                className={`grid h-8 w-12 place-items-center rounded-full transition-all duration-300 ${
                  isActive ? "scale-105 bg-accent shadow-glass-sm text-on-accent animate-bubble" : "text-ink-faint"
                }`}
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
  const { pathname } = useLocation();
  const idx = activeIndex(pathname);

  return (
    <nav className="glass-nav sticky top-3 ml-3 hidden h-[calc(100dvh-1.5rem)] w-60 shrink-0 flex-col gap-1 rounded-[1.75rem] px-3 py-6 md:flex">
      <div className="mb-6 px-2">
        <span className="font-display text-2xl font-bold text-ink">Nook</span>
      </div>
      <div className="relative flex flex-col gap-1">
        <span
          className="pointer-events-none absolute inset-x-0 h-11 rounded-xl bg-accent-soft/70 transition-transform duration-300"
          style={{ transform: `translateY(${idx * 48}px)`, transitionTimingFunction: "var(--ease-glass)" }}
          aria-hidden="true"
        />
        {TABS.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.end}
            className={({ isActive }) =>
              `relative z-10 flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors duration-200 ${
                isActive ? "text-accent-dark" : "text-ink-soft hover:text-ink"
              }`
            }
          >
            <Icon name={t.icon} size={19} />
            {t.label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

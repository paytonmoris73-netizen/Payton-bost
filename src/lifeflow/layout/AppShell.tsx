import type { ReactNode } from "react";
import { BRAND } from "../brand";
import { actions, useData, useStorageError } from "../data/store";
import { hrefFor, useRoute, type Route } from "../lib/route";
import { IconButton } from "../ui/Button";
import { Glass } from "../ui/Glass";
import { Icon, type IconName } from "../ui/Icon";
import { Logo } from "../ui/Logo";

const NAV: { route: Route; label: string; icon: IconName }[] = [
  { route: "today", label: "Today", icon: "today" },
  { route: "planner", label: "Planner", icon: "planner" },
  { route: "tasks", label: "Tasks", icon: "tasks" },
  { route: "settings", label: "Settings", icon: "settings" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const route = useRoute();
  const { settings } = useData();
  const storageError = useStorageError();
  const collapsed = settings.sidebarCollapsed;

  const links = (cls?: string) =>
    NAV.map((n) => (
      <a key={n.route} href={hrefFor(n.route)} aria-current={route === n.route ? "page" : undefined} title={n.label} className={cls}>
        <Icon name={n.icon} />
        <span className="nav-label">{n.label}</span>
      </a>
    ));

  return (
    <div className="shell" data-collapsed={collapsed}>
      <a className="skip-link" href="#main">Skip to content</a>
      <Glass as="aside" className="sidebar" pad="none" aria-label="Sidebar">
        <a className="brand" href={hrefFor("today")} aria-label={`${BRAND.name} home`}>
          <Logo />
          <span className="brand-name">{BRAND.name}</span>
        </a>
        <nav className="nav" aria-label="Main">
          {NAV.slice(0, 3).map((n) => (
            <a key={n.route} className="nav-link" href={hrefFor(n.route)} aria-current={route === n.route ? "page" : undefined} title={n.label}>
              <Icon name={n.icon} />
              <span className="nav-label">{n.label}</span>
            </a>
          ))}
        </nav>
        <div className="sidebar-foot">
          <a className="nav-link" href={hrefFor("settings")} aria-current={route === "settings" ? "page" : undefined} title="Settings">
            <Icon name="settings" />
            <span className="nav-label">Settings</span>
          </a>
          <IconButton
            className="collapse-toggle"
            icon="panelLeft"
            label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            onClick={() => actions.updateSettings({ sidebarCollapsed: !collapsed })}
            style={{ justifySelf: collapsed ? "center" : "start" }}
          />
        </div>
      </Glass>

      <main id="main" className="main" tabIndex={-1}>
        {storageError && <div className="banner banner--error" role="alert" style={{ marginBottom: 16 }}>{storageError}</div>}
        {children}
      </main>

      <Glass as="nav" className="bottom-nav" pad="none" aria-label="Main">{links()}</Glass>
    </div>
  );
}

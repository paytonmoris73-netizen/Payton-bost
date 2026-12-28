import type { ReactNode } from "react";
import { BRAND } from "../brand";
import { actions, useData, useStorageError } from "../data/store";
import { NAV, hrefFor, useRoute } from "../lib/route";
import { IconButton } from "../ui/Button";
import { Glass } from "../ui/Glass";
import { Icon } from "../ui/Icon";
import { Logo } from "../ui/Logo";

export function AppShell({ children }: { children: ReactNode }) {
  const route = useRoute();
  const { settings } = useData();
  const storageError = useStorageError();
  const collapsed = settings.sidebarCollapsed;

  const PRIMARY = ["today", "planner", "assistant", "study"] as const;
  const bottom = [
    ...NAV.filter((n) => (PRIMARY as readonly string[]).includes(n.route)).sort((x, y) => PRIMARY.indexOf(x.route as never) - PRIMARY.indexOf(y.route as never)),
    { route: "more" as const, label: "More", icon: "more" as const },
  ];
  const cur = NAV.find((n) => n.route === route);
  const headTitle = cur ? (cur.route === "assistant" ? "AI Assistant" : cur.label) : route === "search" ? "Search" : route === "settings" ? "Settings" : "More";
  const headIcon = cur ? cur.icon : route === "search" ? "search" : route === "settings" ? "settings" : "more";
  const moreActive = !PRIMARY.some((p) => p === route);
  const links = () =>
    bottom.map((n) => (
      <a key={n.route} href={hrefFor(n.route)} aria-current={(n.route === "more" ? moreActive : route === n.route) ? "page" : undefined}>
        <Icon name={n.icon} />
        <span className="nav-label">{n.route === "assistant" ? "AI" : n.label}</span>
      </a>
    ));

  return (
    <div className="device">
    <div className="shell" data-collapsed={collapsed}>
      <a className="skip-link" href="#main">Skip to content</a>
      <Glass as="aside" className="sidebar" pad="none" aria-label="Sidebar">
        <a className="brand" href={hrefFor("today")} aria-label={`${BRAND.name} home`}>
          <Logo />
          <span className="brand-name">{BRAND.name}</span>
        </a>
        <nav className="nav" aria-label="Main">
          {NAV.map((n) => (
            <a key={n.route} className="nav-link" href={hrefFor(n.route)} aria-current={route === n.route ? "page" : undefined} title={n.label}>
              <Icon name={n.icon} />
              <span className="nav-label">{n.label}</span>
            </a>
          ))}
        </nav>
        <div className="sidebar-foot">
          <a className="nav-link" href={hrefFor("search")} aria-current={route === "search" ? "page" : undefined} title="Search">
            <Icon name="search" />
            <span className="nav-label">Search</span>
          </a>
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
        <div className="m-head" data-route={route}>
          <span className="m-tile" aria-hidden="true"><Icon name={route === "today" ? "assistant" : headIcon} /></span>
          <span className="m-title">{route === "today" ? BRAND.name : headTitle}</span>
          <a className="m-round" href={hrefFor(route === "search" ? "settings" : "search")} aria-label={route === "search" ? "Settings" : "Search"}>
            <Icon name={route === "search" ? "settings" : "search"} />
          </a>
        </div>
        {storageError && <div className="banner banner--error" role="alert" style={{ marginBottom: 16 }}>{storageError}</div>}
        {children}
      </main>

    </div>
    <Glass as="nav" className="bottom-nav" pad="none" aria-label="Main">{links()}</Glass>
    </div>
  );
}

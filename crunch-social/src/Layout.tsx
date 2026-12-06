/* Crunch Social app shell: sidebar on PC/tablet, bottom tabs on phones. Social-first, separate from the Crunch app. */
import { useEffect, useLayoutEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useMe } from "./store";
import { Avatar, usePresence } from "./ui";
import { SafetyBanner } from "./safetyUi";
import { G, Icon } from "./icons";
import { BrandMark, Wordmark } from "./brand";
import { CreateMenu, useUnread } from "./social/chrome";
import { crunchUrl } from "./social/crunch";
export { Icon };

type Item = { to: string; label: string; icon: string; match: (path: string, tab: string | null) => boolean; badge?: "notifs" | "dms" };
const NAV: Item[] = [
  { to: "/", label: "For You", icon: "home", match: (p, t) => p === "/" && (!t || t === "foryou" || t === "following" || t === "posts" || t === "shorts") },
  { to: "/shorts", label: "Shorts", icon: "play", match: (p) => p.startsWith("/shorts") },
  { to: "/?tab=videos", label: "Videos", icon: "video", match: (p, t) => (p === "/" && t === "videos") || p.startsWith("/watch") || p.startsWith("/history") },
  { to: "/?tab=trending", label: "Trending", icon: "fire", match: (p, t) => p === "/" && t === "trending" },
  { to: "/?tab=communities", label: "Communities", icon: "people", match: (p, t) => (p === "/" && t === "communities") || p.startsWith("/c/") },
  { to: "/search", label: "Search", icon: "search", match: (p) => p.startsWith("/search") },
  { to: "/messages", label: "Messages", icon: "msg", match: (p) => p.startsWith("/messages"), badge: "dms" },
  { to: "/notifications", label: "Notifications", icon: "bell", match: (p) => p.startsWith("/notifications"), badge: "notifs" },
];

export function Logo() {
  return <Link to="/" className="press flex items-center gap-2" aria-label="Crunch Social home"><BrandMark size={38} /><span className="flex items-baseline gap-1"><Wordmark className="text-[1.5rem]" /><span className="h-display text-[1.15rem] text-orange-dark">Social</span></span></Link>;
}
const Badge = ({ n }: { n: number }) => (n > 0 ? <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-orange px-1.5 text-[10px] font-bold on-accent">{n > 99 ? "99+" : n}</span> : null);

export function Layout() {
  const me = useMe()!; const loc = useLocation(); const nav = useNavigate(); const tab = new URLSearchParams(loc.search).get("tab");
  const [create, setCreate] = useState(false); const [drawer, setDrawer] = useState(false); const drawerP = usePresence(drawer, 280); const u = useUnread();
  useLayoutEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  useEffect(() => { setDrawer(false); }, [loc.pathname, loc.search]);
  const home = loc.pathname === "/"; const shorts = loc.pathname.startsWith("/shorts");
  const items = me.role === "admin" ? [...NAV, { to: "/moderation", label: "Moderation", icon: "shield", match: (p: string) => p.startsWith("/moderation") }] : NAV;
  const count = (b?: Item["badge"]) => (b === "dms" ? u.dms : b === "notifs" ? u.notifs + u.requests : 0);
  const link = (n: Item, big?: boolean) => {
    const on = n.match(loc.pathname, tab);
    return <Link key={n.to} to={n.to} aria-current={on ? "page" : undefined} title={n.label} className={`press relative flex items-center justify-center gap-3 rounded-[0.95rem] px-3 ${big ? "py-3" : "py-2.5"} text-sm font-medium transition-colors duration-300 lg:justify-start ${on ? "nav-pill nav-on" : "text-charcoal/80 hover:bg-white/60"}`}>
      <Icon n={n.icon} /><span className={big ? "" : "hidden lg:inline"}>{n.label}</span>{(big || true) && <span className={big ? "ml-auto" : "hidden lg:contents"}><Badge n={count(n.badge)} /></span>}
      {!big && count(n.badge) > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-orange lg:hidden" aria-hidden />}
    </Link>;
  };
  const tabs = [
    { to: "/", l: "Home", i: "home", on: home && tab !== "videos" },
    { to: "/shorts", l: "Shorts", i: "play", on: shorts },
    null,
    { to: "/messages", l: "Inbox", i: "msg", on: loc.pathname.startsWith("/messages") || loc.pathname.startsWith("/notifications"), n: u.dms + u.notifs + u.requests },
    { to: "/me", l: "Profile", i: "user", on: loc.pathname === `/u/${me.id}` },
  ] as const;
  const tabIdx = tabs.findIndex((t) => t && t.on);

  return (
    <div className="min-h-screen md:pl-[84px] lg:pl-[17rem]">
      <aside aria-label="Main navigation" className="safe-inset-top fixed bottom-3 left-3 z-40 hidden w-[68px] flex-col rounded-[1.75rem] py-4 card md:flex lg:w-60 lg:px-3">
        <div className="mb-4 flex justify-center lg:justify-start lg:px-2"><span className="lg:hidden"><Link to="/" aria-label="Crunch Social home" className="press block"><BrandMark size={42} /></Link></span><span className="hidden lg:block"><Logo /></span></div>
        <div className="mb-3 px-2 lg:px-0"><button type="button" onClick={() => setCreate(true)} className="press accent-sheen relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-[0.95rem] px-3 py-2.5 text-sm font-bold accent-fill" aria-label="Create"><Icon n="plus" /><span className="hidden lg:inline">Create</span></button></div>
        <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto no-scrollbar px-2 lg:px-0" aria-label="Social">{items.map((n) => link(n))}</nav>
        <div className="space-y-0.5 px-2 pt-3 lg:px-0">
          <Link to="/me" title="Profile" className={`press flex items-center justify-center gap-3 rounded-[0.95rem] px-2 py-2 text-sm font-medium lg:justify-start ${loc.pathname === `/u/${me.id}` ? "nav-pill nav-on" : "hover:bg-white/60"}`}><Avatar emoji={me.emoji} size={28} /><span className="hidden truncate lg:inline">{me.name}</span></Link>
          <Link to="/settings" title="Settings" className={`press flex items-center justify-center gap-3 rounded-[0.95rem] px-3 py-2.5 text-sm font-medium lg:justify-start ${loc.pathname.startsWith("/settings") ? "nav-pill nav-on" : "text-charcoal/80 hover:bg-white/60"}`}><Icon n="settings" /><span className="hidden lg:inline">Settings</span></Link>
          <a href={crunchUrl("/")} target="_blank" rel="noopener" title="Open Crunch" className="press flex items-center justify-center gap-3 rounded-[0.95rem] px-3 py-2.5 text-sm font-medium text-charcoal/80 hover:bg-white/60 lg:justify-start"><Icon n="chefhat" /><span className="hidden lg:inline">Open Crunch ↗</span></a>
        </div>
      </aside>

      {/* phone top bar (home has its own Social bar; Shorts is full screen) */}
      {!home && !shorts && <header className="glass-bar safe-top sticky top-0 z-30 flex items-center gap-2 border-b border-white/50 px-3 pb-2.5 md:hidden">
        <button onClick={() => setDrawer(true)} className="glass press grid h-10 w-10 place-items-center rounded-full" aria-label="Open menu"><Icon n="menu" size={18} /></button>
        <Logo />
        <div className="ml-auto flex items-center gap-2"><Link to="/search" className="glass press grid h-10 w-10 place-items-center rounded-full" aria-label="Search"><Icon n="search" size={18} /></Link></div>
      </header>}
      {home && <div className="flex items-center justify-between px-4 pt-[calc(env(safe-area-inset-top,0px)+0.75rem)] md:hidden"><button onClick={() => setDrawer(true)} className="glass press grid h-10 w-10 place-items-center rounded-full" aria-label="Open menu"><Icon n="menu" size={18} /></button><a href={crunchUrl("/")} target="_blank" rel="noopener" className="btn-ghost !py-1.5 !text-xs"><Icon n="chefhat" size={15} /> Open Crunch</a></div>}

      <main className={`page-enter mx-auto max-w-7xl px-4 pb-32 md:px-8 md:pb-12 ${home ? "pt-3 md:pt-6" : "pt-6"}`} key={loc.pathname}><SafetyBanner /><Outlet /></main>

      <nav className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 md:hidden" aria-label="Primary">
        <div className="glass-thick relative grid grid-cols-5 items-center rounded-[1.9rem] p-1.5">
          {tabIdx >= 0 && <span aria-hidden className="absolute inset-y-1.5 left-1.5 w-[calc((100%-0.75rem)/5)] rounded-[1.5rem] tab-pill transition-transform duration-500 [transition-timing-function:var(--ease-spring)]" style={{ transform: `translate3d(${tabIdx * 100}%,0,0)` }} />}
          {tabs.map((n, i) => n === null
            ? <button key="c" onClick={() => setCreate(true)} className="press accent-sheen relative mx-auto grid h-12 w-12 place-items-center overflow-hidden rounded-full accent-fill" aria-label="Create" aria-expanded={create}><span className={`grid place-items-center transition-transform duration-500 [transition-timing-function:var(--ease-spring)] ${create ? "rotate-[135deg] scale-90" : ""}`}><Icon n="plus" size={24} /></span></button>
            : <Link key={n.to + i} to={n.to} aria-current={n.on ? "page" : undefined} className={`press relative flex flex-col items-center gap-0.5 rounded-[1.5rem] py-1.5 text-[10.5px] font-semibold transition-colors duration-300 ${n.on ? "tab-on" : "text-charcoal/50"}`}><Icon n={n.i} size={22} />{n.l}{"n" in n && n.n > 0 && <span className="absolute right-3 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-orange px-1 text-[9px] font-bold on-accent">{n.n}</span>}</Link>)}
        </div>
      </nav>

      <CreateMenu open={create} onClose={() => setCreate(false)} onStory={() => nav("/?story=new")} />
      {drawerP.mounted && (
        <div className="fixed inset-0 z-[60] md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className={`scrim-blur absolute inset-0 ${drawerP.leaving ? "backdrop-out" : "backdrop-in"}`} onClick={() => setDrawer(false)} />
          <div className={`sheet safe-inset-top absolute bottom-2 left-2 w-72 overflow-y-auto rounded-[1.75rem] p-4 ${drawerP.leaving ? "[animation:drawerIn_260ms_var(--ease-spring)_reverse_both]" : "drawer-in"}`}>
            <div className="mb-4 flex items-center justify-between"><Logo /><button onClick={() => setDrawer(false)} aria-label="Close menu" className="press grid h-9 w-9 place-items-center rounded-full bg-charcoal/[0.07]"><G g="✕" size={15} /></button></div>
            <div className="stagger space-y-0.5">
              {items.map((n) => link(n, true))}
              {link({ to: "/settings", label: "Settings", icon: "settings", match: (p) => p.startsWith("/settings") }, true)}
              {link({ to: "/safety", label: "Safety Center", icon: "shield", match: (p) => p.startsWith("/safety") }, true)}
              <a href={crunchUrl("/")} target="_blank" rel="noopener" className="press flex items-center gap-3 rounded-[0.95rem] px-3 py-3 text-sm font-medium hover:bg-white/60"><Icon n="chefhat" /> Open Crunch ↗</a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

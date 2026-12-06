/* Crunch Social app shell: a phone app laid out like a video app. Top bar (hides on scroll down, returns on scroll up),
   bottom tabs Home · Shorts · Create · Posts · You, and a phone-width column on larger screens. Always dark. */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useMe, useStore } from "./store";
import { Avatar, Modal } from "./ui";
import { SafetyBanner } from "./safetyUi";
import { Icon } from "./icons";
import { BrandMark } from "./brand";
import { useUnread } from "./social/chrome";
export { Icon };

export function Logo() {
  return <Link to="/" className="press flex items-center gap-1.5" aria-label="Crunch Social home"><BrandMark size={30} /><span className="font-display text-[1.35rem] font-extrabold tracking-tight text-[#f1f1f1]">Crunch</span><span className="mt-1 self-start rounded bg-orange px-1 text-[9px] font-extrabold uppercase tracking-wide text-[#0f0f0f]">Social</span></Link>;
}

function CreateSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const nav = useNavigate(); const drafts = useStore((s) => s.drafts.length);
  const go = (to: string) => { onClose(); nav(to); };
  const rows: [string, string, string, string][] = [
    ["play", "Create a Short", "Vertical video, up to 60 seconds", "/create/short"],
    ["video", "Upload a video", "Tutorials, walkthroughs and reviews", "/create/video"],
    ["image", "Create a post", "Photos, recipes, polls and questions", "/create/post"],
    ["camera", "Add to your story", "Disappears after 24 hours", "/posts?story=new"],
    ["note", `Drafts${drafts ? ` (${drafts})` : ""}`, "Finish something you started", "/create/drafts"],
  ];
  return (
    <Modal open={open} onClose={onClose} title="Create">
      <div className="-mx-2">{rows.map(([i, t, d, to]) => (
        <button key={to} type="button" onClick={() => go(to)} className="press flex w-full items-center gap-4 rounded-xl px-2 py-3 text-left hover:bg-[#ffffff12]">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#272727]"><Icon n={i} size={21} fill={i === "play"} /></span>
          <span><b className="block text-[15px] font-semibold">{t}</b><span className="text-xs text-brown">{d}</span></span>
        </button>))}</div>
    </Modal>
  );
}

export function Layout() {
  const me = useMe()!; const loc = useLocation(); const u = useUnread(); const [create, setCreate] = useState(false);
  const shorts = loc.pathname.startsWith("/shorts"); const watch = loc.pathname.startsWith("/watch/");
  const [hidden, setHidden] = useState(false); const lastY = useRef(0);
  useLayoutEffect(() => { window.scrollTo(0, 0); setHidden(false); }, [loc.pathname]);
  // hide the top bar while scrolling down, bring it back on the way up
  useEffect(() => {
    const on = () => { const y = window.scrollY; const d = y - lastY.current; if (Math.abs(d) > 6) { setHidden(d > 0 && y > 80); lastY.current = y; } };
    window.addEventListener("scroll", on, { passive: true }); return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => { document.documentElement.toggleAttribute("data-bar-hidden", hidden); }, [hidden]);
  const tabs = [
    { to: "/", l: "Home", i: "home", on: loc.pathname === "/" || loc.pathname.startsWith("/watch") || loc.pathname.startsWith("/c/") },
    { to: "/shorts", l: "Shorts", i: "play", on: shorts },
    null,
    { to: "/posts", l: "Posts", i: "image", on: loc.pathname.startsWith("/posts") || loc.pathname.startsWith("/p/") },
    { to: "/you", l: "You", i: "user", on: ["/you", "/history", "/saved", "/analytics", "/settings", `/u/${me.id}`].some((p) => loc.pathname.startsWith(p)) },
  ] as const;
  const iconBtn = "press relative grid h-10 w-10 place-items-center rounded-full hover:bg-[#ffffff14]";

  return (
    <div className="mx-auto min-h-screen w-full max-w-[680px] bg-[#0f0f0f] md:border-x md:border-[#1f1f1f]">
      {!shorts && !watch && (
        <header className={`yt-top safe-top sticky top-0 z-30 flex items-center gap-1 pl-3 pr-1 ${hidden ? "yt-hide-up" : ""}`}>
          <Logo />
          <div className="ml-auto flex items-center">
            <Link to="/messages" className={iconBtn} aria-label={`Messages, ${u.dms} unread`}><Icon n="msg" size={22} />{u.dms > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-[#cc0000] px-1 text-[9px] font-bold text-[#fff]">{u.dms}</span>}</Link>
            <Link to="/notifications" className={iconBtn} aria-label={`Notifications, ${u.notifs + u.requests} new`}><Icon n="bell" size={22} />{u.notifs + u.requests > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-[#cc0000] px-1 text-[9px] font-bold text-[#fff]">{u.notifs + u.requests > 9 ? "9+" : u.notifs + u.requests}</span>}</Link>
            <Link to="/search" className={iconBtn} aria-label="Search"><Icon n="search" size={22} /></Link>
          </div>
        </header>
      )}

      <main className={`page-enter ${shorts ? "" : "pb-24"} ${watch ? "" : "px-3"}`} key={loc.pathname}>{!shorts && <div className={watch ? "px-3" : ""}><SafetyBanner /></div>}<Outlet /></main>

      <nav className="yt-tabbar fixed bottom-0 left-1/2 z-40 w-full max-w-[680px] -translate-x-1/2 pb-[env(safe-area-inset-bottom)]" aria-label="Primary">
        <div className="grid h-[52px] grid-cols-5 items-center">
          {tabs.map((t, i) => t === null
            ? <button key="c" type="button" onClick={() => setCreate(true)} className="press mx-auto grid h-9 w-9 place-items-center rounded-full border border-[#f1f1f1]/80" aria-label="Create" aria-expanded={create}><Icon n="plus" size={22} /></button>
            : <Link key={t.to + i} to={t.to} aria-current={t.on ? "page" : undefined} className={`yt-tab press relative flex flex-col items-center gap-0.5 text-[10px] transition-opacity ${t.on ? "font-bold opacity-100" : "opacity-75"}`}>
                {t.i === "user" ? <span className={`rounded-full ${t.on ? "ring-2 ring-[#f1f1f1]" : ""}`}><Avatar emoji={me.emoji} size={24} /></span> : <Icon n={t.i} size={24} fill={t.on && t.i !== "image"} />}
                {t.l}
                {t.to === "/you" && u.notifs + u.requests > 0 && <span className="absolute right-[30%] top-0 h-2 w-2 rounded-full bg-[#cc0000]" aria-hidden />}
              </Link>)}
        </div>
      </nav>
      <CreateSheet open={create} onClose={() => setCreate(false)} />
    </div>
  );
}

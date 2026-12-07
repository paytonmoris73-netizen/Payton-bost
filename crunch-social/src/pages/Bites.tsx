import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Icon } from "../icons";
import { ALL_RECIPES, INGREDIENTS } from "../data";
import { photoFor } from "../photos";
import { useMediaUrl } from "../media";
import { useCatalogue, useMe, useStore } from "../store";
import { Avatar, Bump, Empty, Modal, toast, useDone } from "../ui";
import type { Post, Recipe } from "../types";
import { fmtCount, inShorts, rankFeed, SHORT_CATS, visibleComments } from "../social/core";
import { CommentsPanel, DislikeButton, FollowButton, MoreMenu, ReactionButton, RecipePanel, RichText, SaveSheet, ShareSheet, shareOf, useAuthor, useVisiblePosts, Verified } from "../social/kit";
import { ingIdOf } from "../social/slice";
import { crunchUrl } from "../social/crunch";

/* Crunch Shorts (formerly Bites). One dish per screen, swipe up for the next.
   The twist: every Short is cookable. Double-tap for Yum, open the full recipe over the video, grab its ingredients
   for your list, remix it in the Combiner. Media far from the screen isn't mounted, and only the visible video plays. */

const recipeOf = (id?: string) => (id ? ALL_RECIPES.find((r) => r.id === id) ?? useStore.getState().customRecipes.find((r) => r.id === id) : undefined);

function Media({ p, recipe, active, near, muted, volume, cc, onTime, onWait, vidRef }: { p: Post; recipe?: Recipe; active: boolean; near: boolean; muted: boolean; volume: number; cc: boolean; onTime: (f: number, cur: number, dur: number) => void; onWait: (w: boolean) => void; vidRef: React.MutableRefObject<HTMLVideoElement | null> }) {
  const stored = useMediaUrl(near ? p.media?.id : undefined); const poster = useMediaUrl(near ? p.thumb : undefined); const captions = useMediaUrl(near ? p.captionsId : undefined);
  const still = photoFor(p.id) ?? (recipe ? photoFor(recipe.id, recipe.photo) : undefined);
  const start = p.trim?.start ?? 0, end = p.trim?.end;
  useEffect(() => {
    const v = vidRef.current; if (!v) return;
    if (active) { if (v.currentTime < start) v.currentTime = start; v.play().catch(() => undefined); } else { v.pause(); v.currentTime = start; onTime(0, 0, 0); }
  }, [active, stored, onTime, start, vidRef]);
  useEffect(() => { const v = vidRef.current; if (v) v.volume = volume; }, [volume, vidRef, stored]);
  useEffect(() => { const t = vidRef.current?.textTracks?.[0]; if (t) t.mode = cc ? "showing" : "hidden"; }, [cc, captions, vidRef]);
  if (!near) return <div className="absolute inset-0 bite-ph" style={{ "--h": p.hue } as CSSProperties} />;
  if (p.media?.kind === "video") {
    return stored
      ? <video ref={vidRef} src={stored} poster={poster} className="absolute inset-0 h-full w-full object-cover" muted={muted} loop={!end} playsInline preload="metadata"
          onWaiting={() => onWait(true)} onPlaying={() => onWait(false)} onCanPlay={() => onWait(false)}
          onTimeUpdate={(e) => { const v = e.currentTarget; if (end && v.currentTime >= end) { v.currentTime = start; v.play().catch(() => undefined); } const d = (end ?? v.duration) - start; if (d > 0) onTime(Math.min(1, (v.currentTime - start) / d), v.currentTime - start, d); }}>
          {captions && <track kind="subtitles" src={captions} srcLang="en" label="Captions" />}
        </video>
      : <div className="absolute inset-0 bite-ph" style={{ "--h": p.hue } as CSSProperties} />;
  }
  const src = p.media?.kind === "image" ? stored : still;
  if (src) return <img src={src} alt="" className={`absolute inset-0 h-full w-full object-cover ${active ? "kenburns" : ""}`} decoding="async" draggable={false} />;
  return (
    <div className="absolute inset-0 bite-ph" style={{ "--h": p.hue } as CSSProperties}>
      <div className="absolute left-1/2 top-[42%] grid aspect-square w-[min(64%,320px)] -translate-x-1/2 -translate-y-1/2 place-items-center">
        <span className="cover-plate bite-plate" aria-hidden /><span className="cover-food relative text-[7rem]" aria-hidden>{p.emoji}</span>
      </div>
    </div>
  );
}

function Rail({ p, onComments, onShare, onGrab, grabbed, onRemix, saved, onSave, className = "", dark }: {
  p: Post; onComments: () => void; onShare: () => void; onGrab: () => void; grabbed: boolean; onRemix: () => void; saved: boolean; onSave: () => void; className?: string; dark?: boolean;
}) {
  const B = ({ icon, label, on, onClick, fill, title }: { icon: string; label: string; on?: boolean; onClick: () => void; fill?: boolean; title: string }) => (
    <button type="button" onClick={onClick} aria-label={title} aria-pressed={on} className="press flex flex-col items-center gap-1 text-[11px] font-semibold">
      <span className={`bite-btn grid h-12 w-12 place-items-center rounded-full ${on ? "on" : ""}`}><Bump on={on}><Icon n={icon} size={22} fill={fill && on} /></Bump></span>{label}
    </button>
  );
  return (
    <div className={`bite-rail flex flex-col items-center gap-3.5 ${className}`}>
      <ReactionButton p={p} vertical />
      <DislikeButton id={p.id} vertical />
      <B icon="msg" label={fmtCount(visibleComments(p).length)} onClick={onComments} title="Comments" />
      <B icon="bookmark" label={p.saves ? fmtCount(p.saves) : "Save"} on={saved} fill onClick={onSave} title={saved ? "Saved. Change collections" : "Save"} />
      {p.ingredients.length > 0 && <B icon="basket" label={grabbed ? "Added" : "Grab"} on={grabbed} onClick={onGrab} title="Add its ingredients to my shopping list" />}
      {(p.comboIngredients?.length || p.ingredients.some(ingIdOf)) && <B icon="combine" label="Remix" onClick={onRemix} title="Remix these ingredients in the Food Combiner" />}
      <B icon="share" label={p.shares ? fmtCount(p.shares) : "Share"} onClick={onShare} title="Share" />
      <MoreMenu p={p} dark={!dark} />
    </div>
  );
}

function Bite({ p, active, near, muted, setMuted, volume, setVolume, cc, setCc, openComments }: { p: Post; index: number; total: number; active: boolean; near: boolean; muted: boolean; setMuted: (m: boolean) => void; volume: number; setVolume: (v: number) => void; cc: boolean; setCc: (v: boolean) => void; openComments?: boolean }) {
  const cat = useCatalogue(); const me = useMe()!;
  const saved = useStore((s) => s.savedPosts.includes(p.id)); const react = useStore((s) => s.react); const lists = useStore((s) => s.lists); const addToList = useStore((s) => s.addToList); const createList = useStore((s) => s.createList);
  const recordView = useStore((s) => s.recordView); const setWatch = useStore((s) => s.setWatch); const mine = useStore((s) => s.reactions[p.id] ?? (s.likedPosts.includes(p.id) ? "like" : undefined));
  const author = useAuthor(p.userId, { name: p.userName, emoji: p.userEmoji });
  const r = p.recipeId ? cat.find((x) => x.id === p.recipeId) : undefined; const recipe = r && (r.status === "published" || r.creatorId === me.id) ? r : undefined;
  const [comments, setComments] = useState(!!openComments); const [share, setShare] = useState(false); const [save, setSave] = useState(false); const [panel, setPanel] = useState(false); const [more, setMore] = useState(false);
  const [grabbed, fireGrab] = useDone(2200); const [progress, setProgress] = useState(0); const [paused, setPaused] = useState(false); const [waiting, setWaiting] = useState(false);
  const [yum, setYum] = useState(0); const lastTap = useRef(0); const vid = useRef<HTMLVideoElement | null>(null); const bar = useRef<HTMLDivElement>(null);
  const watched = useRef({ ms: 0, last: 0, max: 0, cur: 0, dur: 0 });
  const onTime = useCallback((f: number, cur: number, dur: number) => {
    setProgress(f); const w = watched.current; const now = performance.now();
    if (w.last && now - w.last < 1500 && f > 0) w.ms += now - w.last; w.last = f > 0 ? now : 0; w.max = Math.max(w.max, f); w.cur = cur; w.dur = dur;
  }, []);
  const isVideo = p.media?.kind === "video";
  // count a view (real watched time) when this Short leaves the screen
  useEffect(() => {
    if (!active) return;
    const t0 = performance.now(); watched.current = { ms: 0, last: 0, max: 0, cur: 0, dur: 0 };
    return () => {
      const w = watched.current; const ms = isVideo ? w.ms : performance.now() - t0; const frac = isVideo ? w.max : Math.min(1, ms / 5000);
      if (ms > 1200) { recordView(p.id, ms, frac); if (isVideo && w.dur) setWatch(p.id, w.cur, w.dur); }
    };
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps

  const tap = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button,a,[role=slider],[role=menu]")) return;
    const now = Date.now();
    if (now - lastTap.current < 300) { setYum((n) => n + 1); if (!mine) react(p.id, "like"); lastTap.current = 0; return; }   // double tap = Yum
    lastTap.current = now;
    if (isVideo) { const v = vid.current; if (v) { if (v.paused) { v.play().catch(() => undefined); setPaused(false); } else { v.pause(); setPaused(true); } } }
  };
  useEffect(() => { if (!active) setPaused(false); }, [active]);
  const grab = () => {
    const id = lists[0]?.id ?? createList("Groceries");
    addToList(id, p.ingredients.map((name) => ({ name, category: INGREDIENTS.find((i) => i.name === name)?.category })));
    fireGrab(); toast(`${p.ingredients.length} ingredient${p.ingredients.length === 1 ? "" : "s"} added to your shopping list`);
  };
  const remix = () => window.open(crunchUrl(`/combiner?ing=${(p.comboIngredients?.length ? p.comboIngredients : p.ingredients.map(ingIdOf).filter(Boolean)).join(",")}`), "_blank", "noopener");
  const seek = (e: React.PointerEvent) => { const v = vid.current; const el = bar.current; if (!v || !el) return; const k = Math.max(0, Math.min(1, (e.clientX - el.getBoundingClientRect().left) / el.offsetWidth)); const s = p.trim?.start ?? 0; const d = (p.trim?.end ?? v.duration) - s; v.currentTime = s + k * d; };
  const rail = { p, saved, grabbed, onSave: () => setSave(true), onComments: () => setComments(true), onShare: () => setShare(true), onGrab: grab, onRemix: remix };
  const long = p.text.length > 90;

  return (
    <>
      <div className="bite-frame relative h-full w-full overflow-hidden md:aspect-[9/16] md:h-[calc(100%-1.5rem)] md:w-auto md:rounded-[1.75rem]" onPointerUp={tap}>
        <Media p={p} recipe={recipe} active={active} near={near} muted={muted} volume={volume} cc={cc} onTime={onTime} onWait={setWaiting} vidRef={vid} />
        <div className="bite-shade pointer-events-none absolute inset-0" aria-hidden />
        {p.overlay && <p className="short-overlay pointer-events-none absolute inset-x-6 -translate-y-1/2 text-center" style={{ top: `${p.overlay.y * 100}%` }}>{p.overlay.text}</p>}
        {yum > 0 && <span key={yum} className="yum-burst pointer-events-none absolute left-1/2 top-1/2" aria-hidden><span className="yum-face">😋</span>{["🔥", "✨", "🧡", "✨", "🔥"].map((e, i) => <i key={i} style={{ "--a": `${-70 + i * 35}deg` } as CSSProperties}>{e}</i>)}</span>}
        {isVideo && active && waiting && !paused && <span className="pointer-events-none absolute left-1/2 top-1/2 h-11 w-11 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#fff]/25 border-t-[#fff] spin" role="status" aria-label="Loading" />}
        {isVideo && paused && <span className="pop-in pointer-events-none absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full glass-dark" aria-hidden><Icon n="play" size={26} fill /></span>}
        {isVideo && <div className="group/vol absolute right-3 top-[calc(env(safe-area-inset-top,0px)+7.5rem)] flex flex-col items-center gap-2 md:top-3">
          <button type="button" onClick={() => setMuted(!muted)} className="press grid h-10 w-10 place-items-center rounded-full glass-dark" aria-label={muted ? "Turn sound on" : "Mute"}><Icon n={muted ? "mute" : "sound"} size={19} /></button>
          {!muted && <input type="range" min={0} max={1} step={0.05} value={volume} onChange={(e) => setVolume(Number(e.target.value))} aria-label="Volume" className="player-range vol-vertical hidden md:block" />}
          {p.captionsId && <button type="button" onClick={() => setCc(!cc)} aria-pressed={cc} className={`press grid h-10 w-10 place-items-center rounded-full glass-dark ${cc ? "text-orange" : ""}`} aria-label={cc ? "Hide captions" : "Show captions"}><span className="rounded border border-current px-1 text-[10px] font-bold">CC</span></button>}
        </div>}

        {/* caption + the cookable twist */}
        <div className="absolute inset-x-0 bottom-0 flex items-end gap-3 p-4 pb-[calc(env(safe-area-inset-bottom,0px)+6.5rem)] text-[#fff] md:pb-5">
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex items-center gap-2.5">
              <Link to={`/u/${p.userId}`} className="rounded-full ring-2 ring-[#fff]/80"><Avatar emoji={author.emoji} hue={author.hue} size={38} /></Link>
              <Link to={`/u/${p.userId}`} className="flex min-h-8 min-w-0 items-center gap-1 truncate font-bold drop-shadow">{author.name}{author.verified && <Verified />}</Link>
              <FollowButton id={p.userId} dark />
            </div>
            <p className={`text-sm leading-snug drop-shadow ${more ? "max-h-40 overflow-y-auto" : "line-clamp-2"}`} onClick={() => long && setMore(!more)}><RichText text={p.text} className="[&_a]:!text-[#fff] [&_a]:underline-offset-2" /></p>
            {long && !more && <button type="button" onClick={() => setMore(true)} className="text-xs font-bold opacity-90">more</button>}
            {p.ingredients.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{p.ingredients.slice(0, 5).map((i) => <span key={i} className="shrink-0 rounded-full bg-[#fff]/20 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-0 bite-chip">{i}</span>)}</div>}
            {recipe && <button type="button" onClick={() => setPanel(true)} className="press mt-3 inline-flex max-w-full items-center gap-2 rounded-full accent-fill px-4 py-2 text-sm font-bold"><Icon n="chefhat" size={17} /> <span className="truncate">View Recipe · {recipe.title}</span></button>}
            <p className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold opacity-85"><Icon n="sound" size={13} /> Original audio · {author.name}{p.views ? ` · ${fmtCount(p.views)} views` : ""}</p>
          </div>
          <Rail {...rail} className="shrink-0 text-[#fff] md:hidden" />
        </div>
        {isVideo && <div ref={bar} role="slider" aria-label="Seek" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} tabIndex={-1} onPointerDown={seek} className="absolute inset-x-0 bottom-0 flex h-4 cursor-pointer items-end md:rounded-b-[1.75rem]"><div className="h-[3px] w-full bg-[#fff]/25"><div className="h-full origin-left bg-orange transition-transform duration-300 ease-linear" style={{ transform: `scaleX(${progress})` }} /></div></div>}
      </div>
      <Rail {...rail} dark className="hidden text-charcoal md:flex" />

      <Modal open={comments} onClose={() => setComments(false)} title="Comments"><CommentsPanel p={p} /></Modal>
      <ShareSheet open={share} onClose={() => setShare(false)} item={shareOf(p)} postId={p.id} />
      <SaveSheet open={save} onClose={() => setSave(false)} item={{ kind: "post", id: p.id, title: p.text }} />
      <RecipePanel r={recipe} open={panel} onClose={() => setPanel(false)} />
    </>
  );
}

/** md+ renders Shorts inside the page; phones get a full-screen layer on <body> (outside the animated page wrapper,
 *  whose transform would otherwise move a fixed layer mid-animation) with the page behind it locked. */
function useWide() {
  const q = "(min-width: 768px)"; const [w, setW] = useState(() => typeof matchMedia === "function" && matchMedia(q).matches);
  useEffect(() => { const m = matchMedia(q); const f = () => setW(m.matches); m.addEventListener?.("change", f); return () => m.removeEventListener?.("change", f); }, []);
  return w;
}

export default function Bites() {
  const wide = useWide(); const me = useMe()!;
  useEffect(() => { if (wide) return; const h = document.documentElement; const was = h.style.overflow; h.style.overflow = "hidden"; return () => { h.style.overflow = was; }; }, [wide]);
  const visible = useVisiblePosts(); const notInterested = useStore((s) => s.notInterested); const [sp, setSp] = useSearchParams(); const nav = useNavigate();
  useEffect(() => { if (sp.get("new") === "1") nav("/create/short", { replace: true }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const catId = sp.get("cat") ?? "all"; const c = SHORT_CATS.find((x) => x.id === catId);
  const startId = sp.get("p");
  // rank once per category (personalised), keep that order; brand-new Shorts go on top
  const [order, setOrder] = useState<string[]>([]);
  useEffect(() => {
    const s = useStore.getState(); const pool = visible.filter((p) => inShorts(p) && (!c || c.test(p, recipeOf(p.recipeId))));
    const ranked = rankFeed(pool.filter((p) => p.media), { now: Date.now(), meId: me.id, interests: s.interests, following: new Set(s.following), seen: s.seen, notInterested: s.notInterested, recipeOf });
    const mineNew = pool.filter((p) => p.userId === me.id && p.media && Date.now() - Date.parse(p.at ?? "") < 36e5);
    const rest = pool.filter((p) => !p.media);
    const ids = [...new Set([...mineNew, ...ranked, ...rest].map((p) => p.id))];
    if (startId && pool.some((p) => p.id === startId)) { ids.splice(ids.indexOf(startId), 1); ids.unshift(startId); }
    setOrder(ids);
  }, [catId]); // eslint-disable-line react-hooks/exhaustive-deps
  const feed = useMemo(() => {
    const byId = new Map(visible.map((p) => [p.id, p]));
    const fresh = visible.filter((p) => inShorts(p) && !order.includes(p.id) && p.userId === me.id && (!c || c.test(p, recipeOf(p.recipeId))));
    return [...fresh, ...order.map((id) => byId.get(id))].filter((p): p is Post => !!p && (p.id === startId || (!notInterested.posts.includes(p.id) && !notInterested.users.includes(p.userId))));
  }, [visible, order, notInterested, me.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [active, setActive] = useState(0);
  const [muted, setMuted] = useState(true); const [volume, setVolume] = useState(1); const [cc, setCc] = useState(false); const scroller = useRef<HTMLDivElement>(null);
  const openComments = sp.get("c") === "1";

  // which slide is on screen
  useEffect(() => {
    const root = scroller.current; if (!root) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i)); }), { root, threshold: 0.6 });
    root.querySelectorAll(".bite-slide").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [feed.length]);
  const go = (d: number) => scroller.current?.querySelector<HTMLElement>(`[data-i="${Math.min(feed.length - 1, Math.max(0, active + d))}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest("input,textarea,[role=dialog]")) return; if (e.key === "ArrowDown" || e.key === "j") { e.preventDefault(); go(1); } if (e.key === "ArrowUp" || e.key === "k") { e.preventDefault(); go(-1); } if (e.key === "m") setMuted(!muted); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });

  // a new Short goes to the top of the feed: take the poster there
  const firstId = feed[0]?.id; const seenFirst = useRef(firstId);
  useEffect(() => { if (firstId !== seenFirst.current) { seenFirst.current = firstId; scroller.current?.scrollTo({ top: 0 }); setActive(0); } }, [firstId]);
  const setCat = (id: string) => { const n = new URLSearchParams(sp); n.delete("p"); n.delete("c"); if (id === "all") n.delete("cat"); else n.set("cat", id); setSp(n, { replace: true }); scroller.current?.scrollTo({ top: 0 }); setActive(0); };
  const chips = (dark: boolean) => (
    <div className="no-scrollbar pointer-events-auto overflow-x-auto"><div className="flex w-max gap-1.5">{[{ id: "all", label: "For you", emoji: "✨" }, ...SHORT_CATS].map((x) => <button key={x.id} type="button" aria-pressed={catId === x.id} onClick={() => setCat(x.id)} className={dark ? `press whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold ${catId === x.id ? "bg-[#fff] text-[#25231F]" : "bg-[#000]/30 text-[#fff] backdrop-blur-sm"}` : "pick sm whitespace-nowrap"}>{x.emoji} {x.label}</button>)}</div></div>
  );

  const ui = (
    <div role="region" aria-label="Crunch Shorts" className="bites fixed inset-0 z-[35] bg-[#120c08] md:relative md:inset-auto md:z-auto md:-mx-2 md:-mt-3 md:h-[calc(100dvh-8.5rem)] md:bg-transparent">
      {/* top bar (phone) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 space-y-2 p-3 pt-[calc(env(safe-area-inset-top,0px)+0.75rem)] text-[#fff] md:hidden">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => (history.length > 1 ? nav(-1) : nav("/"))} className="press pointer-events-auto grid h-10 w-10 place-items-center rounded-full glass-dark" aria-label="Back"><Icon n="back" size={20} /></button>
          <h1 className="h-display text-2xl drop-shadow">Shorts</h1>
          <Link to="/search?type=short" className="press pointer-events-auto ml-auto grid h-10 w-10 place-items-center rounded-full glass-dark" aria-label="Search Shorts"><Icon n="search" size={18} /></Link>
          <Link to="/create/short" className="press pointer-events-auto inline-flex items-center gap-1.5 rounded-full accent-fill px-4 py-2 text-sm font-bold"><Icon n="plus" size={17} /> Create</Link>
        </div>
        {chips(true)}
      </div>
      {/* header (PC) */}
      <div className="mb-2 hidden items-center justify-between gap-4 md:flex">
        <div className="min-w-0"><h1 className="h-display text-3xl">Crunch Shorts</h1><p className="text-sm text-brown">Swipe or use ↑ ↓. Double-tap for Yum, hold the heart for more reactions. Every Short is cookable.</p></div>
        <Link to="/create/short" className="btn-primary shrink-0"><Icon n="plus" size={17} /> Create a Short</Link>
      </div>
      <div className="mb-2 hidden md:block">{chips(false)}</div>

      {feed.length === 0 ? <div className="grid h-full place-items-center p-6"><Empty emoji="🎬" title={c ? `No ${c.label} Shorts yet` : "No Shorts yet"} text="Post the first one: record or upload a short vertical video and attach its recipe." action={<Link className="btn-primary" to="/create/short">Create a Short</Link>} /></div> : (
        <div ref={scroller} className="no-scrollbar h-full snap-y snap-mandatory overflow-y-auto overscroll-contain md:h-[calc(100%-6.25rem)]">
          {feed.map((p, i) => <section key={p.id} data-i={i} className="bite-slide relative flex h-full snap-start snap-always items-center justify-center md:gap-5" aria-label={`Short ${i + 1} of ${feed.length} by ${p.userName}`}>{Math.abs(i - active) <= 2 ? <Bite p={p} index={i} total={feed.length} active={i === active} near={Math.abs(i - active) <= 1} muted={muted} setMuted={setMuted} volume={volume} setVolume={setVolume} cc={cc} setCc={setCc} openComments={openComments && p.id === startId} /> : <div className="bite-frame h-full w-full md:aspect-[9/16] md:h-[calc(100%-1.5rem)] md:w-auto md:rounded-[1.75rem]" aria-hidden />}</section>)}
        </div>
      )}
      {/* up / down (PC) */}
      {feed.length > 1 && <div className="absolute right-0 top-1/2 hidden -translate-y-1/2 flex-col gap-3 md:flex">
        <button type="button" className="btn-ghost !h-12 !w-12 !p-0" onClick={() => go(-1)} disabled={active === 0} aria-label="Previous Short"><Icon n="up" size={22} /></button>
        <button type="button" className="btn-ghost !h-12 !w-12 !p-0" onClick={() => go(1)} disabled={active >= feed.length - 1} aria-label="Next Short"><Icon n="down" size={22} /></button>
      </div>}
    </div>
  );
  return wide ? ui : createPortal(ui, document.body);
}

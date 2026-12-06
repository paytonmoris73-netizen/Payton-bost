/* Home: chips, then a personalised mix of full-width videos, a Shorts shelf and posts. */
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ALL_RECIPES, CREATORS } from "../../data";
import { Icon } from "../../icons";
import { useMe, useStore } from "../../store";
import type { Post } from "../../types";
import { Avatar, Skeleton } from "../../ui";
import { chronological, inShorts, kindOf, rankFeed, SHORT_CATS } from "../core";
import { PostCard, ShortTile, useVisiblePosts, VideoRow } from "../kit";
import { CommunitiesView } from "./Communities";
import { TrendingView } from "./Trending";

const recipeOf = (id?: string) => (id ? ALL_RECIPES.find((r) => r.id === id) ?? useStore.getState().customRecipes.find((r) => r.id === id) : undefined);
const CHIPS = [
  { id: "all", label: "All" }, { id: "subs", label: "Subscriptions" }, { id: "videos", label: "Videos" }, { id: "shorts", label: "Shorts" },
  { id: "trending", label: "Trending" }, { id: "communities", label: "Communities" }, ...SHORT_CATS.map((c) => ({ id: c.id, label: c.label })),
];

export function ShortsShelf({ items, title = "Shorts" }: { items: Post[]; title?: string }) {
  if (!items.length) return null;
  return (
    <section className="-mx-3 mb-2 border-y border-[#ffffff14] py-4">
      <div className="mb-3 flex items-center gap-2 px-3"><span className="grid h-7 w-7 place-items-center rounded-lg bg-orange text-[#0f0f0f]"><Icon n="play" size={16} fill /></span><h2 className="text-[17px] font-bold">{title}</h2></div>
      <div className="no-scrollbar flex gap-2 overflow-x-auto px-3">{items.map((p) => <div key={p.id} className="w-[42%] shrink-0 sm:w-[30%]"><ShortTile p={p} /></div>)}</div>
    </section>
  );
}

export default function Home() {
  const me = useMe()!; const nav = useNavigate(); const [sp, setSp] = useSearchParams(); const chip = sp.get("chip") ?? sp.get("tab") ?? "all";
  const visible = useVisiblePosts(); const following = useStore((s) => s.following); const live = useRef(visible); live.current = visible;
  const setChip = (id: string) => { if (id === "shorts") return nav("/shorts"); setSp(id === "all" ? {} : { chip: id }, { replace: true }); window.scrollTo({ top: 0, behavior: "smooth" }); };
  // rank once per chip so the feed doesn't jump around while you read it
  const [order, setOrder] = useState<string[] | null>(null);
  useEffect(() => {
    const s = useStore.getState(); const cat = SHORT_CATS.find((c) => c.id === chip);
    let pool = live.current.filter((p) => !s.dislikes.includes(p.id));
    if (cat) pool = pool.filter((p) => cat.test(p, recipeOf(p.recipeId)));
    if (chip === "videos") pool = pool.filter((p) => kindOf(p) === "video");
    if (chip === "subs") { setOrder(chronological(pool.filter((p) => s.following.includes(p.userId))).map((p) => p.id)); return; }
    setOrder(rankFeed(pool, { now: Date.now(), meId: me.id, interests: s.interests, following: new Set(s.following), seen: s.seen, notInterested: s.notInterested, recipeOf }).map((p) => p.id));
  }, [chip]); // eslint-disable-line react-hooks/exhaustive-deps
  const byId = useMemo(() => new Map(visible.map((p) => [p.id, p])), [visible]);
  const notInterested = useStore((s) => s.notInterested);
  const items = (order ?? []).map((id) => byId.get(id)).filter((p): p is Post => !!p && !notInterested.posts.includes(p.id) && !notInterested.users.includes(p.userId));
  // Shorts with video/photo go to shelves; everything else is a row
  const shorts = items.filter((p) => inShorts(p) && p.media);
  // videos lead: video, post, post, video, post, post… (in ranked order within each kind)
  const rowIds = useMemo(() => {
    const rest = items.filter((p) => !(inShorts(p) && p.media)); const vids = rest.filter((p) => kindOf(p) === "video"); const others = rest.filter((p) => kindOf(p) !== "video");
    if (!vids.length || chip === "videos") return rest.map((p) => p.id);
    const out: Post[] = []; while (vids.length || others.length) { if (vids.length) out.push(vids.shift()!); out.push(...others.splice(0, 2)); }
    return out.map((p) => p.id);
  }, [items.map((p) => p.id).join(), chip]); // eslint-disable-line react-hooks/exhaustive-deps
  const rows = rowIds.map((id) => byId.get(id)).filter((p): p is Post => !!p);
  const [n, setN] = useState(8); const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => { setN(8); }, [chip]);
  useEffect(() => { const el = sentinel.current; if (!el) return; const io = new IntersectionObserver(([e]) => e.isIntersecting && setN((x) => x + 8), { rootMargin: "900px" }); io.observe(el); return () => io.disconnect(); }, [rows.length, chip]);
  const subs = [...CREATORS.filter((c) => following.includes(c.id)).map((c) => ({ id: c.id, name: c.name, emoji: c.emoji, hue: c.hue })), ...useStore.getState().accounts.filter((a) => following.includes(a.id)).map((a) => ({ id: a.id, name: a.name, emoji: a.emoji, hue: 30 }))];

  const blocks: React.ReactNode[] = []; let shelf = 0;
  rows.slice(0, n).forEach((p, i) => {
    if (i === 2 || (i > 2 && (i - 2) % 8 === 0)) { const batch = shorts.slice(shelf * 6, shelf * 6 + 6); if (batch.length) blocks.push(<ShortsShelf key={"s" + shelf} items={batch} />); shelf++; }
    blocks.push(kindOf(p) === "video" ? <VideoRow key={p.id} p={p} /> : <div key={p.id} className="mb-4"><PostCard p={p} /></div>);
  });
  if (rows.length < 3 && shorts.length) blocks.push(<ShortsShelf key="s-end" items={shorts.slice(0, 8)} />);

  return (
    <div>
      <div className="yt-chips no-scrollbar sticky top-[calc(env(safe-area-inset-top,0px)+56px)] z-20 -mx-3 mb-3 flex gap-2 overflow-x-auto px-3 py-2">
        <Link to="/search" className="pick shrink-0 !px-2.5" aria-label="Explore"><Icon n="compass" size={18} /></Link>
        {CHIPS.map((c) => <button key={c.id} type="button" className="pick shrink-0 whitespace-nowrap" aria-pressed={chip === c.id} onClick={() => setChip(c.id)}>{c.label}</button>)}
      </div>
      {chip === "trending" ? <TrendingView /> : chip === "communities" ? <CommunitiesView /> : <>
        {chip === "subs" && <div className="no-scrollbar -mx-3 mb-4 flex gap-4 overflow-x-auto border-b border-[#ffffff14] px-3 pb-4">{subs.length ? subs.map((c) => <Link key={c.id} to={`/u/${c.id}`} className="flex w-16 shrink-0 flex-col items-center gap-1"><Avatar emoji={c.emoji} hue={c.hue} size={56} /><span className="w-full truncate text-center text-[11px] text-brown">{c.name.split(" ")[0]}</span></Link>) : <p className="text-sm text-brown">Subscribe to channels to see their uploads here.</p>}</div>}
        {order === null ? <div className="space-y-5"><Skeleton className="-mx-3 aspect-video" /><Skeleton className="h-12" /><Skeleton className="-mx-3 aspect-video" /></div>
          : !rows.length && !shorts.length ? (
            <div className="grid place-items-center px-6 py-20 text-center">
              <span className="mb-3 grid h-16 w-16 place-items-center rounded-full bg-[#272727]"><Icon n={chip === "videos" ? "video" : chip === "subs" ? "people" : "play"} size={28} /></span>
              <b className="text-lg">{chip === "videos" ? "No videos yet" : chip === "subs" ? "Nothing from your subscriptions yet" : "Nothing here yet"}</b>
              <p className="mt-1 max-w-xs text-sm text-brown">{chip === "videos" ? "Be the first to upload a cooking video." : chip === "subs" ? "When channels you subscribe to post, it shows up here." : "Try another chip, or create something."}</p>
              <Link to={chip === "videos" ? "/create/video" : "/create/post"} className="btn-dark mt-4">{chip === "videos" ? "Upload a video" : "Create"}</Link>
            </div>
          ) : <>
            {blocks}
            {n < rows.length ? <div ref={sentinel}><Skeleton className="-mx-3 aspect-video" /></div> : <p className="py-8 text-center text-sm text-brown">You're all caught up</p>}
          </>}
      </>}
    </div>
  );
}

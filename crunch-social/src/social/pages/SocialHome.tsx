import { CrunchLink } from "../crunch";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ALL_RECIPES, CREATORS } from "../../data";
import { Picks, Segmented } from "../../glass";
import { Icon } from "../../icons";
import { useMe, useStore } from "../../store";
import type { Post } from "../../types";
import { Avatar, Empty, Skeleton } from "../../ui";
import { chronological, inShorts, kindOf, rankFeed, SHORT_CATS, trendingTerms } from "../core";
import { CreateMenu, SocialBar } from "../chrome";
import { FeedItem, FollowButton, ShortTile, useVisiblePosts, Verified } from "../kit";
import { COMMUNITIES } from "../seed";
import { StoriesRow, StoryComposer, StoryViewer, useStoryGroups } from "../Stories";
import { CommunitiesView } from "./Communities";
import { TrendingView } from "./Trending";
import { VideosHub } from "./Videos";

export const SOCIAL_TABS = [
  { value: "foryou", label: "For You" }, { value: "following", label: "Following" }, { value: "shorts", label: "Shorts" }, { value: "videos", label: "Videos" },
  { value: "posts", label: "Posts" }, { value: "trending", label: "Trending" }, { value: "communities", label: "Food Communities" },
] as const;
type Tab = (typeof SOCIAL_TABS)[number]["value"];

const recipeOf = (id?: string) => (id ? ALL_RECIPES.find((r) => r.id === id) ?? useStore.getState().customRecipes.find((r) => r.id === id) : undefined);

/** Ranks once per tab/refresh and then keeps the order, so liking or commenting never reshuffles what you're reading. */
function useFrozenOrder(make: () => Post[], deps: unknown[]) {
  const [order, setOrder] = useState<string[] | null>(null); const [stamp, setStamp] = useState(Date.now());
  useEffect(() => { setOrder(make().map((p) => p.id)); setStamp(Date.now()); }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return { order, stamp };
}

function Feed({ posts, empty }: { posts: Post[]; empty: React.ReactNode }) {
  const [n, setN] = useState(6); const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => { setN(6); }, [posts.length === 0]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const el = sentinel.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setN((x) => x + 6), { rootMargin: "800px" });
    io.observe(el); return () => io.disconnect();
  }, [posts.length]);
  if (!posts.length) return <>{empty}</>;
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-5">
      {posts.slice(0, n).map((p) => <FeedItem key={p.id} p={p} />)}
      {n < posts.length ? <div ref={sentinel} className="grid gap-5" aria-hidden><Skeleton className="h-72 rounded-[1.75rem]" /></div> : <p className="py-6 text-center text-sm text-brown">You're all caught up. Check Trending or a community for more.</p>}
    </div>
  );
}

export default function SocialHome() {
  const me = useMe()!; const [sp, setSp] = useSearchParams(); const tab = (SOCIAL_TABS.some((t) => t.value === sp.get("tab")) ? sp.get("tab") : "foryou") as Tab;
  const [create, setCreate] = useState(false); const [refresh, setRefresh] = useState(0);
  const storyParam = sp.get("story"); const groups = useStoryGroups();
  const setTab = (t: Tab) => { const n = new URLSearchParams(sp); if (t === "foryou") n.delete("tab"); else n.set("tab", t); setSp(n, { replace: true }); };
  const closeStory = () => { const n = new URLSearchParams(sp); n.delete("story"); setSp(n, { replace: true }); };

  const visible = useVisiblePosts(); const following = useStore((s) => s.following); const mode = useStore((s) => s.feedMode); const setMode = useStore((s) => s.setFeedMode);
  const byId = useMemo(() => new Map(visible.map((p) => [p.id, p])), [visible]);
  const live = useRef(visible); live.current = visible;
  const forYou = useFrozenOrder(() => {
    const s = useStore.getState(); const pool = live.current.filter((p) => p.userId !== me.id || Date.now() - Date.parse(p.at ?? "") < 36e5);
    return mode === "latest" ? chronological(pool) : rankFeed(pool, { now: Date.now(), meId: me.id, interests: s.interests, following: new Set(s.following), seen: s.seen, notInterested: s.notInterested, recipeOf });
  }, [tab, mode, refresh]);
  const followFeed = useFrozenOrder(() => chronological(live.current.filter((p) => following.includes(p.userId) || p.userId === me.id)), [tab, refresh, following.length]);
  const notInterested = useStore((s) => s.notInterested);
  const resolve = (o: { order: string[] | null }) => (o.order ?? []).map((id) => byId.get(id)).filter((p): p is Post => !!p && !notInterested.posts.includes(p.id) && !notInterested.users.includes(p.userId));
  const fresh = (o: { stamp: number; order: string[] | null }) => visible.filter((p) => p.at && Date.parse(p.at) > o.stamp && p.userId !== me.id && !o.order?.includes(p.id)).length;

  return (
    <div>
      <SocialBar title="Crunch Social" sub="Shorts, videos and posts from food lovers" onCreate={() => setCreate(true)} />
      <Segmented role="tablist" label="Social sections" options={SOCIAL_TABS} value={tab} onChange={setTab} className="mb-5" />

      {(tab === "foryou" || tab === "following") && (
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start lg:gap-7 xl:grid-cols-[minmax(0,1fr)_21rem]">
          <div className="min-w-0">
            <StoriesRow onNew={() => setSp((p) => { const n = new URLSearchParams(p); n.set("story", "new"); return n; })} openUser={(id) => setSp((p) => { const n = new URLSearchParams(p); n.set("story", id); return n; })} />
            <div className="mx-auto mb-4 flex max-w-2xl flex-wrap items-center justify-between gap-2">
              {tab === "foryou" ? <Segmented size="sm" label="Feed order" options={[{ value: "foryou", label: "Recommended" }, { value: "latest", label: "Latest" }]} value={mode} onChange={setMode} /> : <span className="text-sm text-brown">Newest first from {following.length} {following.length === 1 ? "person" : "people"} you follow</span>}
              <div className="flex items-center gap-2">
                {fresh(tab === "foryou" ? forYou : followFeed) > 0 && <button type="button" onClick={() => setRefresh((r) => r + 1)} className="pop-in rounded-full accent-fill px-3 py-1.5 text-xs font-bold">{fresh(tab === "foryou" ? forYou : followFeed)} new · show</button>}
                <button type="button" onClick={() => { setRefresh((r) => r + 1); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="btn-ghost !px-3 !py-1.5 !text-xs" aria-label="Refresh feed"><Icon n="history" size={15} /> Refresh</button>
              </div>
            </div>
            {tab === "foryou" ? <Feed key={"fy" + refresh + mode} posts={resolve(forYou)} empty={<Empty emoji="🍽️" title="Your feed is empty" text="Follow a few cooks or post something to get started." action={<button className="btn-primary" onClick={() => setCreate(true)}>Create something</button>} />} />
              : <Feed key={"fo" + refresh} posts={resolve(followFeed)} empty={<Empty emoji="👥" title="No posts from people you follow" text="Follow creators from For You, Trending or their profiles and their new Shorts, videos and posts land here." action={<button className="btn-primary" onClick={() => setTab("trending")}>Find creators</button>} />} />}
          </div>
          <SideRail />
        </div>
      )}
      {tab === "shorts" && <ShortsTab posts={visible} />}
      {tab === "videos" && <VideosHub onCreate={() => setCreate(true)} />}
      {tab === "posts" && <PostsTab posts={visible} />}
      {tab === "trending" && <TrendingView />}
      {tab === "communities" && <CommunitiesView />}

      <CreateMenu open={create} onClose={() => setCreate(false)} onStory={() => setSp((p) => { const n = new URLSearchParams(p); n.set("story", "new"); return n; })} />
      <StoryComposer open={storyParam === "new"} onClose={closeStory} />
      {storyParam && storyParam !== "new" && groups.some((g) => g.userId === storyParam) && <StoryViewer order={groups} start={storyParam} onClose={closeStory} />}
    </div>
  );
}

function ShortsTab({ posts }: { posts: Post[] }) {
  const [cat, setCat] = useState("all");
  const shorts = useMemo(() => posts.filter((p) => inShorts(p)).sort((a, b) => Number(!!b.media) - Number(!!a.media)), [posts]);
  const c = SHORT_CATS.find((x) => x.id === cat);
  const list = c ? shorts.filter((p) => c.test(p, recipeOf(p.recipeId))) : shorts;
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="h-display text-2xl">Crunch Shorts</h2><p className="text-sm text-brown">Vertical food videos. Every Short can carry its full recipe.</p></div>
        <Link to={`/shorts${cat !== "all" ? `?cat=${cat}` : ""}`} className="btn-primary"><Icon n="play" size={16} fill /> Watch {c ? c.label : "Shorts"}</Link>
      </div>
      <div className="no-scrollbar -mx-4 mb-5 overflow-x-auto px-4 md:mx-0 md:px-0"><div className="flex w-max gap-2">
        <button type="button" className="pick" aria-pressed={cat === "all"} onClick={() => setCat("all")}>All</button>
        {SHORT_CATS.map((x) => <button key={x.id} type="button" className="pick" aria-pressed={cat === x.id} onClick={() => setCat(x.id)}>{x.emoji} {x.label}</button>)}
      </div></div>
      {list.length ? <div className="stagger grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">{list.slice(0, 40).map((p) => <ShortTile key={p.id} p={p} />)}</div>
        : <Empty emoji="🎬" title={`No ${c?.label ?? ""} Shorts yet`} text="Be the first: record or upload a vertical video and attach its recipe." action={<Link to="/create/short" className="btn-primary">Create a Short</Link>} />}
    </div>
  );
}

const POST_FILTERS = [{ value: "all", label: "All" }, { value: "photo", label: "Photos" }, { value: "recipe", label: "Recipes" }, { value: "combo", label: "Combos" }, { value: "review", label: "Reviews" }, { value: "question", label: "Questions" }, { value: "poll", label: "Polls" }, { value: "tip", label: "Tips" }, { value: "progress", label: "Progress" }] as const;
function PostsTab({ posts }: { posts: Post[] }) {
  const [f, setF] = useState<(typeof POST_FILTERS)[number]["value"]>("all");
  const list = useMemo(() => chronological(posts.filter((p) => kindOf(p) === "post" && (f === "all" || (f === "photo" ? !!(p.images?.length || p.media?.kind === "image") : f === "recipe" ? !!p.recipeId || p.postType === "recipe" : p.postType === f)))), [posts, f]);
  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start lg:gap-7 xl:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="min-w-0">
        <div className="mx-auto mb-4 max-w-2xl"><Picks options={POST_FILTERS} value={f} onChange={(v) => setF(v as typeof f)} size="sm" label="Post type" /></div>
        <Feed key={f} posts={list} empty={<Empty emoji="📸" title="No posts like that yet" action={<Link to="/create/post" className="btn-primary">Create a post</Link>} />} />
      </div>
      <SideRail />
    </div>
  );
}

/** PC side rail: people to follow (from your interests), trending tags, communities. */
function SideRail() {
  const me = useMe()!; const following = useStore((s) => s.following); const interests = useStore((s) => s.interests); const accounts = useStore((s) => s.accounts); const members = useStore((s) => s.communityMembers); const custom = useStore((s) => s.communities);
  const visible = useVisiblePosts();
  const people = useMemo(() => {
    const all = [...CREATORS.map((c) => ({ id: c.id, name: c.name, emoji: c.emoji, hue: c.hue, verified: !!c.verified, sub: c.handle })), ...accounts.filter((a) => a.id !== me.id && a.privacy.publicProfile).map((a) => ({ id: a.id, name: a.name, emoji: a.emoji, hue: 30, verified: false, sub: a.handle }))];
    const tagsOf = (id: string) => visible.filter((p) => p.userId === id).flatMap((p) => [...(p.hashtags ?? []).map((t) => `t:${t}`), ...p.ingredients.map((i) => `i:${i.toLowerCase()}`)]);
    return all.filter((p) => !following.includes(p.id)).map((p) => ({ ...p, s: (interests[`u:${p.id}`] ?? 0) + tagsOf(p.id).reduce((t, k) => t + Math.max(0, interests[k] ?? 0), 0) / 5 })).sort((a, b) => b.s - a.s).slice(0, 4);
  }, [following, interests, accounts, me.id, visible]);
  const tags = useMemo(() => trendingTerms(visible, (p) => p.hashtags ?? []).slice(0, 8), [visible]);
  const comms = [...COMMUNITIES, ...custom].filter((c) => !(members[c.id] ?? []).includes(me.id)).slice(0, 3);
  return (
    <aside className="sticky top-24 hidden space-y-4 lg:block" aria-label="Suggestions">
      <div className="card p-5">
        <h2 className="h-display mb-3 text-lg">Cooks you might like</h2>
        {people.length === 0 ? <p className="text-sm text-brown">You follow everyone we know. Nice.</p> : <ul className="space-y-3">{people.map((c) => (
          <li key={c.id} className="flex items-center gap-3"><Link to={`/u/${c.id}`}><Avatar emoji={c.emoji} hue={c.hue} size={40} /></Link><Link to={`/u/${c.id}`} className="min-w-0 flex-1"><b className="flex items-center gap-1 truncate text-sm">{c.name}{c.verified && <Verified size={12} />}</b><span className="block truncate text-xs text-brown">{c.sub}</span></Link><FollowButton id={c.id} small /></li>))}</ul>}
      </div>
      {tags.length > 0 && <div className="card p-5"><h2 className="h-display mb-3 text-lg">Trending tags</h2><div className="flex flex-wrap gap-1.5">{tags.map((t) => <Link key={t.term} to={`/search?q=${encodeURIComponent("#" + t.term)}`} className="chip">#{t.term} <span className="text-brown">{t.posts}</span></Link>)}</div></div>}
      {comms.length > 0 && <div className="card p-5"><h2 className="h-display mb-3 text-lg">Communities</h2><ul className="space-y-2.5">{comms.map((c) => <li key={c.id}><Link to={`/c/${c.id}`} className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-[0.9rem] tile text-xl">{c.emoji}</span><span className="min-w-0 flex-1"><b className="block truncate text-sm">{c.name}</b><span className="block truncate text-xs text-brown">{c.description}</span></span></Link></li>)}</ul><Link to="/?tab=communities" className="mt-3 block text-sm font-semibold text-brown">All communities →</Link></div>}
      <div className="card p-5 text-sm"><b>Challenges &amp; leaderboards</b><p className="mt-1 text-brown">Weekly cooking challenges and top creators live in Community.</p><CrunchLink to="/community" className="btn-ghost mt-3 !py-2">Open Community</CrunchLink></div>
    </aside>
  );
}

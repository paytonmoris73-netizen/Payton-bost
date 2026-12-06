import { CrunchLink } from "../crunch";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CREATORS, TRENDING_COMBOS } from "../../data";
import { Icon } from "../../icons";
import { useCatalogue, useIngredients, useStore } from "../../store";
import type { Post } from "../../types";
import { Avatar, Cover, Empty } from "../../ui";
import { emerging, kindOf, visibleComments, SHORT_CATS, trending, trendingTerms, trendScore } from "../core";
import { FollowButton, PostCard, recipeLink, ShortTile, useVisiblePosts, VideoCard, Verified } from "../kit";

/** Everything here is ranked from real activity: reactions, comments, saves, shares and tracked views, weighted by age. */
export function TrendingView() {
  const visible = useVisiblePosts(); const cat = useCatalogue(); const ings = useIngredients(); const accounts = useStore((s) => s.accounts); const saved = useStore((s) => s.saved);
  const [area, setArea] = useState("all");
  const now = Date.now();
  const recipeOf = (id?: string) => cat.find((r) => r.id === id);
  const pool = useMemo(() => (area === "all" ? visible : visible.filter((p) => SHORT_CATS.find((c) => c.id === area)?.test(p, recipeOf(p.recipeId)))), [visible, area]); // eslint-disable-line react-hooks/exhaustive-deps
  const top = useMemo(() => trending(pool, now), [pool]); // eslint-disable-line react-hooks/exhaustive-deps
  const shorts = top.filter((p) => kindOf(p) === "short" && p.media).slice(0, 10);
  const videos = top.filter((p) => kindOf(p) === "video").slice(0, 6);
  const discussions = top.filter((p) => kindOf(p) === "post" && (p.postType === "question" || p.postType === "poll" || p.comments.length >= 2)).slice(0, 4);
  const combos = top.filter((p) => p.postType === "combo" || p.comboIngredients?.length).slice(0, 4);
  // recipes: linked posts' engagement + this device's saves + catalogue views
  const recipes = useMemo(() => {
    const m = new Map<string, number>();
    pool.forEach((p) => { if (p.recipeId) m.set(p.recipeId, (m.get(p.recipeId) ?? 0) + trendScore(p, now) * 4); });
    cat.filter((r) => r.status === "published" && !r.bundleOf).forEach((r) => m.set(r.id, (m.get(r.id) ?? 0) + Math.log1p(r.views) * 0.2 + Math.log1p(r.sales) * 0.4 + (saved.includes(r.id) ? 0.5 : 0)));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => cat.find((r) => r.id === id)).filter(Boolean).slice(0, 6) as typeof cat;
  }, [pool, cat, saved]); // eslint-disable-line react-hooks/exhaustive-deps
  const creators = useMemo(() => {
    const m = new Map<string, number>(); pool.forEach((p) => m.set(p.userId, (m.get(p.userId) ?? 0) + trendScore(p, now)));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id, s]) => { const c = CREATORS.find((x) => x.id === id); const a = accounts.find((x) => x.id === id); return { id, s, name: c?.name ?? a?.name ?? "Cook", emoji: c?.emoji ?? a?.emoji ?? "🍳", hue: c?.hue ?? 30, verified: !!c?.verified, posts: pool.filter((p) => p.userId === id).length }; });
  }, [pool, accounts]); // eslint-disable-line react-hooks/exhaustive-deps
  const tags = useMemo(() => trendingTerms(pool, (p) => p.hashtags ?? []).slice(0, 10), [pool]);
  const rising = useMemo(() => emerging(pool, now).slice(0, 6), [pool]); // eslint-disable-line react-hooks/exhaustive-deps
  const hotIngs = useMemo(() => trendingTerms(pool, (p) => p.ingredients).slice(0, 8), [pool]);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h2 className="h-display text-2xl">Trending on Crunch</h2><p className="text-sm text-brown">Ranked by reactions, comments, saves, shares and views, with newer activity counting more.</p></div></div>
      <div className="no-scrollbar -mx-4 mb-6 overflow-x-auto px-4 md:mx-0 md:px-0"><div className="flex w-max gap-2"><button type="button" className="pick" aria-pressed={area === "all"} onClick={() => setArea("all")}>Everything</button>{SHORT_CATS.map((c) => <button key={c.id} type="button" className="pick" aria-pressed={area === c.id} onClick={() => setArea(c.id)}>{c.emoji} {c.label}</button>)}</div></div>
      {!top.length && !recipes.length ? <Empty emoji="📈" title="Nothing trending here yet" text="As people react, comment, save and share, the most active food lands here." /> : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-9">
            {shorts.length > 0 && <section><h3 className="h-display mb-3 flex items-center gap-2 text-xl"><Icon n="fire" size={20} /> Popular Shorts</h3><div className="no-scrollbar -mx-4 overflow-x-auto px-4 md:mx-0 md:px-0"><div className="flex w-max gap-3">{shorts.map((p, i) => <div key={p.id} className="relative w-36 sm:w-40"><span className="absolute -left-1 -top-2 z-10 grid h-7 w-7 place-items-center rounded-full accent-fill text-xs font-black shadow">{i + 1}</span><ShortTile p={p} /></div>)}</div></div></section>}
            {videos.length > 0 && <section><h3 className="h-display mb-3 text-xl">Popular videos</h3><div className="grid gap-x-4 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">{videos.map((p) => <VideoCard key={p.id} p={p} />)}</div></section>}
            {recipes.length > 0 && <section><h3 className="h-display mb-3 text-xl">Trending recipes</h3><div className="grid gap-3 sm:grid-cols-2">{recipes.map((r, i) => <CrunchLink key={r.id} to={recipeLink(r)} className="card lift flex items-center gap-3 p-3"><span className="w-5 text-center text-sm font-black text-brown">{i + 1}</span><Cover emoji={r.emoji} hue={r.hue} id={r.id} photo={r.photo} className="h-14 w-14 shrink-0 rounded-[1rem]" size="text-3xl" /><span className="min-w-0"><b className="block truncate">{r.title}</b><span className="text-xs text-brown">{r.cuisine} · {r.prepMin + r.cookMin} min{pool.filter((p) => p.recipeId === r.id).length ? ` · in ${pool.filter((p) => p.recipeId === r.id).length} post${pool.filter((p) => p.recipeId === r.id).length === 1 ? "" : "s"}` : ""}</span></span></CrunchLink>)}</div></section>}
            <section><h3 className="h-display mb-3 text-xl">Viral food combinations</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {combos.map((p) => <ComboCard key={p.id} p={p} />)}
                {TRENDING_COMBOS.slice(0, Math.max(0, 4 - combos.length)).map((c) => <CrunchLink key={c.name} to={`/combiner?ing=${c.ids.join(",")}`} className="card lift flex items-center gap-3 p-4"><span className="flex -space-x-2">{c.ids.slice(0, 3).map((id) => <span key={id} className="grid h-10 w-10 place-items-center rounded-full bg-cream text-xl ring-2 ring-ivory">{ings.find((x) => x.id === id)?.emoji}</span>)}</span><span className="min-w-0"><b className="block truncate">{c.name}</b><span className="text-xs text-brown">{c.note} · Crunch pick</span></span></CrunchLink>)}
              </div>
            </section>
            {discussions.length > 0 && <section><h3 className="h-display mb-3 text-xl">Popular discussions</h3><div className="mx-auto grid max-w-2xl gap-5">{discussions.map((p) => <PostCard key={p.id} p={p} />)}</div></section>}
          </div>
          <aside className="space-y-4">
            {creators.length > 0 && <div className="card p-5"><h3 className="h-display mb-3 text-lg">Trending creators</h3><ul className="space-y-3">{creators.map((c) => <li key={c.id} className="flex items-center gap-3"><Link to={`/u/${c.id}`}><Avatar emoji={c.emoji} hue={c.hue} size={40} /></Link><Link to={`/u/${c.id}`} className="min-w-0 flex-1"><b className="flex items-center gap-1 truncate text-sm">{c.name}{c.verified && <Verified size={12} />}</b><span className="text-xs text-brown">{c.posts} trending post{c.posts === 1 ? "" : "s"}</span></Link><FollowButton id={c.id} small /></li>)}</ul></div>}
            {tags.length > 0 && <div className="card p-5"><h3 className="h-display mb-3 text-lg">Hashtags</h3><ol className="space-y-1.5">{tags.map((t, i) => <li key={t.term}><Link to={`/search?q=${encodeURIComponent("#" + t.term)}`} className="hit-block flex items-center gap-3 text-sm"><span className="w-5 text-xs font-bold text-brown">{i + 1}</span><b className="flex-1">#{t.term}</b><span className="text-xs text-brown">{t.posts} post{t.posts === 1 ? "" : "s"}</span></Link></li>)}</ol></div>}
            <div className="card p-5"><h3 className="h-display mb-1 text-lg">Emerging food trends</h3><p className="mb-3 text-xs text-brown">Ingredients showing up more in the last 3 days than the 11 before.</p>
              {rising.length ? <ul className="space-y-1.5">{rising.map((r) => <li key={r.term}><Link to={`/search?q=${encodeURIComponent(r.term)}`} className="hit-block flex items-center gap-2 text-sm capitalize"><Icon n="up" size={14} className="text-sage-dark" /><b className="flex-1">{r.term}</b><span className="text-xs normal-case text-brown">{r.recent} recent post{r.recent === 1 ? "" : "s"}</span></Link></li>)}</ul>
                : <div className="flex flex-wrap gap-1.5">{hotIngs.map((t) => <Link key={t.term} to={`/search?q=${encodeURIComponent(t.term)}`} className="chip capitalize">{t.term}</Link>)}{!hotIngs.length && <p className="text-sm text-brown">Not enough recent posts to spot a trend yet.</p>}</div>}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

function ComboCard({ p }: { p: Post }) {
  const ings = useIngredients(); const ids = p.comboIngredients?.length ? p.comboIngredients : p.ingredients.map((n) => ings.find((i) => i.name.toLowerCase() === n.toLowerCase())?.id).filter(Boolean) as string[];
  return <CrunchLink to={`/combiner?ing=${ids.join(",")}`} className="card lift flex items-center gap-3 p-4"><span className="flex -space-x-2">{ids.slice(0, 3).map((id) => <span key={id} className="grid h-10 w-10 place-items-center rounded-full bg-cream text-xl ring-2 ring-ivory">{ings.find((x) => x.id === id)?.emoji}</span>)}</span><span className="min-w-0"><b className="block truncate">{p.ingredients.join(" + ")}</b><span className="text-xs text-brown">by {p.userName} · {p.likes + visibleComments(p).length + p.saves + (p.shares ?? 0)} interactions</span></span></CrunchLink>;
}

import { CrunchLink } from "../crunch";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CREATORS } from "../../data";
import { matchScore } from "../../engine";
import { Select } from "../../glass";
import { Icon } from "../../icons";
import { useCatalogue, useIngredients, useMe, useStore } from "../../store";
import type { Post } from "../../types";
import { Avatar, Cover, Empty, useDebounced } from "../../ui";
import { engagement, kindOf, POST_CATEGORIES, postTime, SHORT_CATS, trendingTerms, VIDEO_CATEGORIES } from "../core";
import { FollowButton, PostCard, recipeLink, ShortTile, useVisiblePosts, Verified, VideoCard } from "../kit";
import { useCommunities } from "./Communities";

const TYPES = [{ value: "all", label: "All" }, { value: "creators", label: "Creators" }, { value: "short", label: "Shorts" }, { value: "video", label: "Videos" }, { value: "post", label: "Posts" }, { value: "recipes", label: "Recipes" }, { value: "ingredients", label: "Ingredients" }, { value: "tags", label: "Hashtags" }, { value: "communities", label: "Communities" }] as const;
type T = (typeof TYPES)[number]["value"];
const DATES = [{ value: "any", label: "Any time" }, { value: "1", label: "Last 24 hours" }, { value: "7", label: "This week" }, { value: "30", label: "This month" }, { value: "365", label: "This year" }];

export default function SocialSearch() {
  const me = useMe()!; const [sp, setSp] = useSearchParams(); const [q, setQ] = useState(sp.get("q") ?? ""); const dq = useDebounced(q.trim(), 120);
  const [type, setType] = useState<T>((sp.get("type") as T) || "all"); const [date, setDate] = useState("any"); const [sort, setSort] = useState<"relevance" | "popular" | "new">("relevance"); const [category, setCategory] = useState("");
  const recent = useStore((s) => s.searches); const record = useStore((s) => s.recordSearch); const clear = useStore((s) => s.clearSearches); const learn = useStore((s) => s.learnTerms);
  const visible = useVisiblePosts(); const cat = useCatalogue(); const ings = useIngredients(); const accounts = useStore((s) => s.accounts); const comms = useCommunities(); const input = useRef<HTMLInputElement>(null);
  useEffect(() => { const n = new URLSearchParams(); if (dq) n.set("q", dq); if (type !== "all") n.set("type", type); setSp(n, { replace: true }); }, [dq, type]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const x = sp.get("q") ?? ""; if (x !== q && x !== dq) setQ(x); }, [sp]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!dq) return; const t = setTimeout(() => { record(dq); learn(dq.replace(/^#/, "").split(/\s+/).filter((w) => w.length > 2), "search"); }, 1200); return () => clearTimeout(t); }, [dq]); // eslint-disable-line react-hooks/exhaustive-deps

  const tag = dq.startsWith("#") ? dq.slice(1).toLowerCase() : null; const now = Date.now();
  const r = useMemo(() => {
    if (!dq) return null;
    const text = (p: Post) => [p.title, p.text, p.userName, ...(p.hashtags ?? []).map((h) => "#" + h), ...p.ingredients, p.category].filter(Boolean).join(" ");
    const inDate = (p: Post) => date === "any" || now - postTime(p, now) <= Number(date) * 864e5;
    const posts = visible.map((p) => ({ p, s: tag ? ((p.hashtags ?? []).some((h) => h === tag || h.startsWith(tag)) ? 3 : 0) : matchScore(dq, text(p)) }))
      .filter((x) => x.s > 0 && inDate(x.p) && (!category || x.p.category === category))
      .sort((a, b) => (sort === "new" ? postTime(b.p, now) - postTime(a.p, now) : sort === "popular" ? engagement(b.p) - engagement(a.p) : b.s - a.s + (engagement(b.p) - engagement(a.p)) / 500))
      .map((x) => x.p);
    const creators = tag ? [] : [...CREATORS.map((c) => ({ id: c.id, name: c.name, handle: c.handle, emoji: c.emoji, hue: c.hue, verified: !!c.verified, bio: c.bio })), ...accounts.filter((a) => a.id !== me.id && a.privacy.publicProfile).map((a) => ({ id: a.id, name: a.name, handle: a.handle, emoji: a.emoji, hue: 30, verified: false, bio: a.bio }))]
      .map((c) => ({ c, s: matchScore(dq, c.name + " " + c.handle + " " + c.bio) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).map((x) => x.c);
    const recipes = tag ? [] : cat.filter((x) => x.status === "published" && matchScore(dq, x.title + " " + x.cuisine + " " + x.categories.join(" ") + " " + x.ingredients.map((i) => i.name).join(" ")) > 0).slice(0, 24);
    const ingredients = tag ? [] : ings.filter((i) => matchScore(dq, i.name + " " + i.category) > 0).slice(0, 12);
    const tags = trendingTerms(visible, (p) => p.hashtags ?? []).filter((t) => (tag ? t.term.startsWith(tag) : matchScore(dq.replace(/^#/, ""), t.term) > 0)).slice(0, 12);
    const communities = comms.filter((c) => matchScore(dq.replace(/^#/, ""), c.name + " " + c.description + " " + c.tags.join(" ")) > 0);
    const foodCats = tag ? [] : SHORT_CATS.filter((c) => matchScore(dq, c.label) > 0);
    return { posts, creators, recipes, ingredients, tags, communities, foodCats };
  }, [dq, visible, cat, ings, accounts, comms, date, sort, category]); // eslint-disable-line react-hooks/exhaustive-deps

  const suggestions = useMemo(() => {
    if (!q.trim() || q.trim() === dq) return [];
    const x = q.trim().toLowerCase();
    return [...new Set([...trendingTerms(visible, (p) => p.hashtags ?? []).map((t) => "#" + t.term), ...CREATORS.map((c) => c.name), ...ings.map((i) => i.name), ...cat.slice(0, 80).map((c) => c.title)])].filter((s) => s.toLowerCase().includes(x)).slice(0, 6);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps
  const trendingSearches = useMemo(() => trendingTerms(visible, (p) => p.hashtags ?? []).slice(0, 8), [visible]);
  const posts = r?.posts ?? []; const byKind = (k: string) => posts.filter((p) => kindOf(p) === k);
  const count = r ? { all: 0, creators: r.creators.length, short: byKind("short").length, video: byKind("video").length, post: byKind("post").length, recipes: r.recipes.length, ingredients: r.ingredients.length, tags: r.tags.length, communities: r.communities.length } : null;
  const show = (t: T) => type === "all" || type === t;
  const cats = type === "video" ? VIDEO_CATEGORIES : type === "post" ? POST_CATEGORIES : [...new Set([...VIDEO_CATEGORIES, ...POST_CATEGORIES])];

  return (
    <div>
      <h1 className="sr-only">Search Crunch Social</h1>
      <div className="mb-4 flex items-center gap-2"><Link to="/" className="btn-ghost !h-11 !w-11 shrink-0 !p-0" aria-label="Back to Social"><Icon n="back" size={18} /></Link>
        <form role="search" className="relative flex-1" onSubmit={(e) => { e.preventDefault(); if (q.trim()) record(q.trim()); input.current?.blur(); }}>
          <Icon n="search" size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-brown" />
          <input ref={input} autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search creators, Shorts, videos, recipes, #tags…" className="input !rounded-full !py-3 !pl-11 !text-base" aria-label="Search Crunch Social" />
          {q && <button type="button" onClick={() => { setQ(""); input.current?.focus(); }} className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-charcoal/[0.07]" aria-label="Clear search"><Icon n="close" size={14} /></button>}
          {suggestions.length > 0 && <div className="menu pop-in absolute inset-x-0 top-full z-30 mt-2">{suggestions.map((s) => <button key={s} type="button" className="menu-item hover:bg-charcoal/[0.06]" onClick={() => setQ(s)}><Icon n="search" size={15} /> {s}</button>)}</div>}
        </form>
      </div>
      <div className="no-scrollbar -mx-4 mb-3 overflow-x-auto px-4 md:mx-0 md:px-0"><div className="flex w-max gap-2">{TYPES.map((t) => <button key={t.value} type="button" className="pick" aria-pressed={type === t.value} onClick={() => setType(t.value)}>{t.label}{count && t.value !== "all" && count[t.value] ? <span className="ml-1 text-brown">{count[t.value]}</span> : null}</button>)}</div></div>
      {dq && (type === "all" || type === "short" || type === "video" || type === "post") && <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:max-w-2xl">
        <Select label="Upload date" value={date} onChange={setDate} options={DATES} />
        <Select label="Sort by" value={sort} onChange={(v) => setSort(v as typeof sort)} options={[{ value: "relevance", label: "Relevance" }, { value: "popular", label: "Most popular" }, { value: "new", label: "Newest" }]} />
        <Select label="Category" value={category} onChange={setCategory} options={[{ value: "", label: "All categories" }, ...cats.map((c) => ({ value: c, label: c }))]} />
      </div>}

      {!dq ? (
        <div className="grid gap-5 md:grid-cols-2">
          <div className="card p-5"><div className="mb-3 flex items-center justify-between"><h2 className="h-display text-lg">Recent searches</h2>{recent.length > 0 && <button type="button" className="text-xs font-semibold text-brown" onClick={clear}>Clear</button>}</div>{recent.length ? <div className="flex flex-wrap gap-1.5">{recent.map((x) => <button key={x} type="button" className="chip" onClick={() => setQ(x)}><Icon n="history" size={13} /> {x}</button>)}</div> : <p className="text-sm text-brown">Your searches stay on this device.</p>}</div>
          <div className="card p-5"><h2 className="h-display mb-3 text-lg">Trending searches</h2>{trendingSearches.length ? <div className="flex flex-wrap gap-1.5">{trendingSearches.map((t) => <button key={t.term} type="button" className="chip" onClick={() => setQ("#" + t.term)}>#{t.term}</button>)}</div> : <p className="text-sm text-brown">Nothing trending yet.</p>}</div>
          <div className="card p-5"><h2 className="h-display mb-3 text-lg">Popular creators</h2><ul className="space-y-3">{[...CREATORS].sort((a, b) => b.followers - a.followers).slice(0, 4).map((c) => <li key={c.id} className="flex items-center gap-3"><Link to={`/u/${c.id}`}><Avatar emoji={c.emoji} hue={c.hue} size={40} /></Link><Link to={`/u/${c.id}`} className="min-w-0 flex-1"><b className="flex items-center gap-1 text-sm">{c.name}{c.verified && <Verified size={12} />}</b><span className="text-xs text-brown">{c.handle}</span></Link><FollowButton id={c.id} small /></li>)}</ul></div>
          <div className="card p-5"><h2 className="h-display mb-3 text-lg">Browse food categories</h2><div className="flex flex-wrap gap-1.5">{SHORT_CATS.map((c) => <Link key={c.id} to={`/shorts?cat=${c.id}`} className="chip">{c.emoji} {c.label}</Link>)}</div></div>
        </div>
      ) : r && (
        <div className="space-y-8">
          {show("creators") && r.creators.length > 0 && <section><h2 className="h-display mb-3 text-xl">Creators</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{r.creators.slice(0, type === "all" ? 3 : 30).map((c) => <div key={c.id} className="card flex items-center gap-3 p-3"><Link to={`/u/${c.id}`}><Avatar emoji={c.emoji} hue={c.hue} size={48} /></Link><Link to={`/u/${c.id}`} className="min-w-0 flex-1"><b className="flex items-center gap-1 truncate">{c.name}{c.verified && <Verified size={13} />}</b><span className="block truncate text-xs text-brown">{c.handle}</span></Link><FollowButton id={c.id} small /></div>)}</div></section>}
          {show("tags") && r.tags.length > 0 && <section><h2 className="h-display mb-3 text-xl">Hashtags</h2><div className="flex flex-wrap gap-2">{r.tags.map((t) => <button key={t.term} type="button" onClick={() => setQ("#" + t.term)} className="chip !py-2">#{t.term} <span className="text-brown">· {t.posts} post{t.posts === 1 ? "" : "s"}</span></button>)}</div></section>}
          {show("communities") && r.communities.length > 0 && <section><h2 className="h-display mb-3 text-xl">Communities</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{r.communities.map((c) => <Link key={c.id} to={`/c/${c.id}`} className="card lift flex items-center gap-3 p-3"><span className="grid h-12 w-12 place-items-center rounded-[1rem] tile text-2xl">{c.emoji}</span><span className="min-w-0"><b className="block truncate">{c.name}</b><span className="line-clamp-1 text-xs text-brown">{c.description}</span></span></Link>)}</div></section>}
          {type === "all" && r.foodCats.length > 0 && <section><h2 className="h-display mb-3 text-xl">Food categories</h2><div className="flex flex-wrap gap-2">{r.foodCats.map((c) => <Link key={c.id} to={`/shorts?cat=${c.id}`} className="chip !py-2">{c.emoji} {c.label} Shorts</Link>)}</div></section>}
          {show("short") && byKind("short").length > 0 && <section><h2 className="h-display mb-3 text-xl">Shorts</h2><div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">{byKind("short").slice(0, type === "all" ? 6 : 60).map((p) => <ShortTile key={p.id} p={p} />)}</div></section>}
          {show("video") && byKind("video").length > 0 && <section><h2 className="h-display mb-3 text-xl">Videos</h2><div className="grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">{byKind("video").slice(0, type === "all" ? 3 : 60).map((p) => <VideoCard key={p.id} p={p} />)}</div></section>}
          {show("recipes") && r.recipes.length > 0 && <section><h2 className="h-display mb-3 text-xl">Recipes</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{r.recipes.slice(0, type === "all" ? 6 : 24).map((x) => <CrunchLink key={x.id} to={recipeLink(x)} className="card lift flex items-center gap-3 p-3"><Cover emoji={x.emoji} hue={x.hue} id={x.id} photo={x.photo} className="h-14 w-14 shrink-0 rounded-[1rem]" size="text-3xl" /><span className="min-w-0"><b className="block truncate">{x.title}</b><span className="text-xs text-brown">{x.cuisine} · {x.prepMin + x.cookMin} min{x.price > 0 ? ` · $${x.price.toFixed(2)}` : " · Free"}</span></span></CrunchLink>)}</div></section>}
          {show("ingredients") && r.ingredients.length > 0 && <section><h2 className="h-display mb-3 text-xl">Ingredients</h2><div className="flex flex-wrap gap-2">{r.ingredients.map((i) => <CrunchLink key={i.id} to={`/shop/${i.id}`} className="chip !py-2">{i.emoji} {i.name}</CrunchLink>)}</div></section>}
          {show("post") && byKind("post").length > 0 && <section><h2 className="h-display mb-3 text-xl">Posts</h2><div className="mx-auto grid max-w-2xl gap-5">{byKind("post").slice(0, type === "all" ? 4 : 40).map((p) => <PostCard key={p.id} p={p} />)}</div></section>}
          {count && Object.values(count).every((n) => !n) && <Empty emoji="🔍" title={`Nothing found for “${dq}”`} text="Try a different word, an ingredient, or a #hashtag." />}
        </div>
      )}
    </div>
  );
}

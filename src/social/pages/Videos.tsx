import { useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ALL_RECIPES } from "../../data";
import { totalMin } from "../../engine";
import { Icon } from "../../icons";
import { useMediaUrl } from "../../media";
import { useCatalogue, useMe, useStore } from "../../store";
import type { Post } from "../../types";
import { Cover, Empty, PageHeader, ask, toast } from "../../ui";
import { ago, featuresOf, fmtCount, fmtDuration, kindOf, postTime, rankFeed, timeAgo, trending, VIDEO_CATEGORIES } from "../core";
import { SwitchRow, ActionRow, AuthorLine, CommentsPanel, FollowButton, MoreMenu, RecipePanel, RichText, ShortTile, Thumb, useVisiblePosts, VideoCard } from "../kit";
import { Player, type PlayerHandle } from "../Player";
import { prefsOf } from "../slice";

const recipeOf = (id?: string) => (id ? ALL_RECIPES.find((r) => r.id === id) ?? useStore.getState().customRecipes.find((r) => r.id === id) : undefined);

function Row({ title, sub, items, to }: { title: string; sub?: string; items: Post[]; to?: string }) {
  if (!items.length) return null;
  return (
    <section className="mb-9">
      <div className="mb-3 flex items-end justify-between"><div><h2 className="h-display text-2xl">{title}</h2>{sub && <p className="text-sm text-brown">{sub}</p>}</div>{to && <Link to={to} className="text-sm font-semibold text-brown hover:text-charcoal">See all →</Link>}</div>
      <div className="stagger grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">{items.map((p) => <VideoCard key={p.id} p={p} />)}</div>
    </section>
  );
}

export function VideosHub({ onCreate }: { onCreate: () => void }) {
  const me = useMe()!; const visible = useVisiblePosts(); const following = useStore((s) => s.following); const watch = useStore((s) => s.watch);
  const [cat, setCat] = useState<string>("All");
  const videos = useMemo(() => visible.filter((p) => kindOf(p) === "video" && p.media), [visible]);
  const list = cat === "All" ? videos : videos.filter((p) => p.category === cat);
  const s = useStore.getState();
  const rec = useMemo(() => rankFeed(list, { now: Date.now(), meId: me.id, interests: s.interests, following: new Set(following), seen: s.seen, notInterested: s.notInterested, recipeOf }), [list.length, cat]); // eslint-disable-line react-hooks/exhaustive-deps
  const cont = Object.entries(watch).filter(([id, w]) => w.dur && w.pos > 5 && w.pos < w.dur - 10 && list.some((p) => p.id === id)).sort((a, b) => Date.parse(b[1].at) - Date.parse(a[1].at)).map(([id]) => list.find((p) => p.id === id)!);
  const featured = trending(list)[0] ?? rec[0];
  const recent = [...list].sort((a, b) => postTime(b) - postTime(a));
  const used = new Set<string>([featured?.id].filter(Boolean) as string[]);
  const take = (arr: Post[], n = 6) => arr.filter((p) => !used.has(p.id)).slice(0, n).map((p) => (used.add(p.id), p));

  if (!videos.length) return (
    <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr] lg:items-center">
      <div className="hero-fill rounded-[2rem] p-7 text-ivory md:p-10">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-orange">Crunch Videos</p>
        <h2 className="h-display mt-2 text-3xl md:text-4xl">Long-form cooking, start to finish</h2>
        <p className="mt-2 max-w-md text-sm text-ivory/80">Tutorials, recipe walkthroughs, food reviews and creator series, with chapters, captions and the full recipe right under the player. No one has uploaded a video yet. Yours can be the first.</p>
        <button type="button" onClick={onCreate} className="btn-primary mt-5"><Icon n="video" size={17} /> Upload a video</button>
      </div>
      <ul className="grid gap-3 text-sm">{[["play", "Premium player", "Speed, captions, chapters, picture-in-picture, theater and full screen."], ["chefhat", "Recipe built in", "Ingredients, times, equipment and steps, saved to your cookbook in one tap."], ["history", "Pick up where you left off", "Continue watching and full watch history you control."]].map(([i, t, d]) => <li key={t} className="card flex items-start gap-3 p-4"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-[0.9rem] accent-fill"><Icon n={i} size={19} /></span><span><b className="block">{t}</b><span className="text-brown">{d}</span></span></li>)}</ul>
    </div>
  );
  return (
    <div>
      <div className="no-scrollbar -mx-4 mb-6 overflow-x-auto px-4 md:mx-0 md:px-0"><div className="flex w-max gap-2">
        {["All", ...VIDEO_CATEGORIES].map((c) => <button key={c} type="button" className="pick" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}
        <Link to="/social/history" className="pick inline-flex items-center gap-1.5"><Icon n="history" size={15} /> History</Link>
      </div></div>
      {!list.length ? <Empty emoji="🎬" title={`No ${cat.toLowerCase()} videos yet`} action={<button className="btn-primary" onClick={onCreate}>Upload one</button>} /> : <>
        {featured && <Link to={`/social/watch/${featured.id}`} className="group card mb-9 grid overflow-hidden md:grid-cols-[1.5fr_1fr]">
          <div className="relative aspect-video overflow-hidden"><Thumb p={featured} className="h-full w-full transition-transform duration-700 [transition-timing-function:var(--ease-spring)] group-hover:scale-[1.03]" /><span className="absolute inset-0 grid place-items-center"><span className="grid h-16 w-16 place-items-center rounded-full glass-dark"><Icon n="play" size={28} fill /></span></span>{featured.duration ? <span className="absolute bottom-3 right-3 rounded-md bg-[#000]/75 px-1.5 py-0.5 text-xs font-bold text-[#fff]">{fmtDuration(featured.duration)}</span> : null}</div>
          <div className="flex flex-col justify-center p-5 md:p-7"><span className="text-xs font-bold uppercase tracking-[0.14em] text-orange-dark">Featured{featured.category ? ` · ${featured.category}` : ""}</span><h2 className="h-display mt-1 text-2xl md:text-3xl">{featured.title || featured.text}</h2><p className="mt-2 line-clamp-3 text-sm text-brown">{featured.text}</p><p className="mt-3 text-xs text-brown">{featured.userName} · {fmtCount(featured.views ?? 0)} views · {timeAgo(postTime(featured))}</p></div>
        </Link>}
        <Row title="Continue watching" items={take(cont)} to="/social/history" />
        <Row title="Recommended for you" sub="Based on what you watch, save and search" items={take(rec)} />
        <Row title="From creators you follow" items={take(recent.filter((p) => following.includes(p.userId)))} />
        <Row title="Trending" sub="Most engagement for their age" items={take(trending(list))} />
        <Row title="Recently uploaded" items={take(recent)} />
        <Row title="Cooking tutorials" items={take(list.filter((p) => p.category === "Cooking tutorial"))} />
        <Row title="Recipe walkthroughs" items={take(list.filter((p) => p.category === "Recipe walkthrough" || p.recipeId))} />
        <Row title="Food experiments" items={take(list.filter((p) => p.category === "Food experiment"))} />
        <Row title="Creator series" items={take(list.filter((p) => p.category === "Creator series"))} />
        <Row title="More videos" items={take(rec, 24)} />
      </>}
    </div>
  );
}

export default function Watch() {
  const { id } = useParams(); const nav = useNavigate(); const me = useMe()!; const cat = useCatalogue();
  const p = useStore((s) => s.posts.find((x) => x.id === id)); const visible = useVisiblePosts();
  const watch = useStore((s) => (id ? s.watch[id] : undefined)); const setWatch = useStore((s) => s.setWatch); const recordView = useStore((s) => s.recordView); const hide = useStore((s) => s.hideFromMe);
  const src = useMediaUrl(p?.media?.id); const poster = useMediaUrl(p?.thumb); const captions = useMediaUrl(p?.captionsId);
  const [theater, setTheater] = useState(false); const [desc, setDesc] = useState(false); const [panel, setPanel] = useState(false); const player = useRef<PlayerHandle>(null);
  const [startAt] = useState(() => watch?.pos ?? 0);
  const recipe = p?.recipeId ? cat.find((r) => r.id === p.recipeId) : undefined;
  const related = useMemo(() => {
    if (!p) return [];
    const f = new Set(featuresOf(p, recipeOf(p.recipeId)).filter((x) => !x.startsWith("k:")));
    return visible.filter((x) => x.id !== p.id && kindOf(x) === "video" && x.media).map((x) => ({ x, s: featuresOf(x, recipeOf(x.recipeId)).filter((k) => f.has(k)).length * 2 + (x.userId === p.userId ? 3 : 0) + Math.log1p(x.views ?? 0) * 0.3 })).sort((a, b) => b.s - a.s).map((r) => r.x).slice(0, 12);
  }, [p, visible]);
  const sameCreatorShorts = visible.filter((x) => p && x.userId === p.userId && kindOf(x) === "short" && x.media).slice(0, 4);
  if (!p || kindOf(p) !== "video" || !visible.some((x) => x.id === p.id)) return <Empty emoji="🎬" title="Video not available" text="It may have been removed, made private, or you don't have permission to see it." action={<Link to="/social?tab=videos" className="btn-primary">Browse videos</Link>} />;
  const disliked = useStore.getState().notInterested.posts.includes(p.id);
  const info = (
    <div className="min-w-0">
      <h1 className="h-display mt-4 text-2xl leading-tight md:text-[1.75rem]">{p.title || p.text}</h1>
      <div className="mt-3"><AuthorLine p={p} right={<div className="flex items-center gap-1"><FollowButton id={p.userId} /><MoreMenu p={p} /></div>} /></div>
      <div className="mt-3"><ActionRow p={p} onComments={() => document.getElementById("comments")?.scrollIntoView({ behavior: "smooth" })} extra={<button type="button" className="pick" aria-pressed={disliked} onClick={() => { hide("post", p.id); toast("Thanks. You'll see fewer videos like this."); }} aria-label="Not for me"><span className="inline-flex items-center gap-1.5"><Icon n="down" size={16} /> Not for me</span></button>} /></div>

      <div className={`mt-4 rounded-[1.4rem] tile p-4 text-sm ${desc ? "" : "cursor-pointer"}`} onClick={() => !desc && setDesc(true)}>
        <b>{fmtCount(p.views ?? 0)} view{(p.views ?? 0) === 1 ? "" : "s"} · {new Date(postTime(p)).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</b>{p.category && <span className="text-brown"> · {p.category}</span>}
        <p className={`mt-1 ${desc ? "" : "line-clamp-2"}`}><RichText text={p.text} /></p>
        {desc && <div className="rise-in mt-4 space-y-4">
          {p.chapters && p.chapters.length > 0 && <div><h3 className="h-display text-lg">Chapters</h3><div className="mt-2 grid gap-1.5 sm:grid-cols-2">{p.chapters.map((c) => <button key={c.t} type="button" onClick={(e) => { e.stopPropagation(); player.current?.seek(c.t); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="press flex items-center gap-3 rounded-[0.9rem] bg-charcoal/[0.04] px-3 py-2 text-left hover:bg-charcoal/[0.07]"><span className="rounded-md bg-orange/25 px-1.5 py-0.5 text-xs font-bold tabular-nums">{fmtDuration(c.t)}</span><span className="truncate">{c.label}</span></button>)}</div></div>}
          {recipe && <div>
            <h3 className="h-display text-lg">Recipe: {recipe.title}</h3>
            <div className="mt-2 grid grid-cols-2 gap-2 text-center text-xs sm:grid-cols-4">{[["Prep", `${recipe.prepMin} min`], ["Cook", `${recipe.cookMin} min`], ["Total", `${totalMin(recipe)} min`], ["Serves", String(recipe.servings)]].map(([k, v]) => <div key={k} className="rounded-[0.9rem] bg-charcoal/[0.04] p-2"><b className="block text-sm">{v}</b><span className="text-brown">{k}</span></div>)}</div>
            {(recipe.price === 0 || recipe.creatorId === me.id) && <>
              <p className="mt-3 font-semibold">Ingredients</p><ul className="mt-1 grid gap-x-6 sm:grid-cols-2">{recipe.ingredients.map((i, k) => <li key={k} className="flex justify-between border-b border-charcoal/[0.06] py-1"><span>{i.name}</span><span className="text-brown">{i.amount}</span></li>)}</ul>
              {recipe.equipment.length > 0 && <p className="mt-3"><b>Equipment:</b> {recipe.equipment.join(", ")}</p>}
              <p className="mt-3 font-semibold">Instructions</p><ol className="mt-1 list-decimal space-y-1 pl-5">{recipe.steps.map((s, k) => <li key={k}>{s.text}</li>)}</ol>
            </>}
            <button type="button" className="btn-primary mt-3" onClick={(e) => { e.stopPropagation(); setPanel(true); }}><Icon n="chefhat" size={16} /> View recipe &amp; save</button>
          </div>}
          {!recipe && p.ingredients.length > 0 && <div><h3 className="h-display text-lg">Ingredients</h3><div className="mt-1 flex flex-wrap gap-1.5">{p.ingredients.map((i) => <span key={i} className="chip">{i}</span>)}</div></div>}
          {p.equipment?.length ? <p><b>Equipment:</b> {p.equipment.join(", ")}</p> : null}
          <button type="button" className="text-sm font-semibold text-brown" onClick={(e) => { e.stopPropagation(); setDesc(false); }}>Show less</button>
        </div>}
        {!desc && <span className="mt-1 block text-xs font-semibold text-brown">{recipe ? "Recipe, chapters and more…" : "More…"}</span>}
      </div>
      {recipe && !desc && <button type="button" onClick={() => setPanel(true)} className="press mt-3 flex w-full items-center gap-3 rounded-[1.2rem] tile p-3 text-left text-sm"><Cover emoji={recipe.emoji} hue={recipe.hue} id={recipe.id} photo={recipe.photo} className="h-12 w-12 shrink-0 rounded-[0.9rem]" size="text-2xl" /><span className="min-w-0 flex-1"><b className="block truncate">{recipe.title}</b><span className="text-xs text-brown">{totalMin(recipe)} min · serves {recipe.servings} · tap for the full recipe</span></span><span className="btn-primary !px-3 !py-1.5 !text-xs">View Recipe</span></button>}

      <section id="comments" className="card mt-5 scroll-mt-24 p-4 md:p-5"><CommentsPanel p={p} /></section>
    </div>
  );
  const side = (
    <aside className="min-w-0 space-y-4">
      {sameCreatorShorts.length > 0 && <div><h2 className="h-display mb-2 text-lg">Shorts from {p.userName.split(" ")[0]}</h2><div className="grid grid-cols-4 gap-2 lg:grid-cols-2 xl:grid-cols-4">{sameCreatorShorts.map((x) => <ShortTile key={x.id} p={x} />)}</div></div>}
      <h2 className="h-display text-lg">Up next</h2>
      {related.length ? <div className="space-y-3">{related.map((x) => <VideoCard key={x.id} p={x} row />)}</div> : <p className="text-sm text-brown">More videos appear here as people upload them.</p>}
    </aside>
  );
  return (
    <div className="-mt-2">
      <button type="button" onClick={() => (history.length > 1 ? nav(-1) : nav("/social?tab=videos"))} className="btn-ghost mb-3 !px-3 !py-1.5 !text-sm"><Icon n="back" size={16} /> Back</button>
      <div className={theater ? "" : "lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-7"}>
        <div className="min-w-0">
          <div className={theater ? "-mx-4 md:-mx-8" : ""}>
            <Player ref={player} key={p.id} src={src} poster={poster} captions={captions} chapters={p.chapters} startAt={startAt} title={p.title || p.text} theater={theater} onTheater={() => setTheater(!theater)}
              onProgress={(pos, dur) => setWatch(p.id, pos, dur)} onView={(ms, f) => recordView(p.id, ms, f)} onEnded={() => { if (related[0]) toast(`Up next: ${related[0].title || related[0].text.slice(0, 40)}`); }} />
          </div>
          {theater ? <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-7">{info}<div className="mt-5">{side}</div></div> : info}
        </div>
        {!theater && <div className="mt-6 lg:mt-0">{side}</div>}
      </div>
      <RecipePanel r={recipe} open={panel} onClose={() => setPanel(false)} />
    </div>
  );
}

export function History() {
  const me = useMe()!; const watch = useStore((s) => s.watch); const posts = useStore((s) => s.posts); const remove = useStore((s) => s.removeWatch); const clear = useStore((s) => s.clearWatch); const setSocial = useStore((s) => s.setSocial);
  const items = Object.entries(watch).map(([id, w]) => ({ p: posts.find((x) => x.id === id), w })).filter((x): x is { p: Post; w: typeof x.w } => !!x.p).sort((a, b) => Date.parse(b.w.at) - Date.parse(a.w.at));
  const paused = prefsOf(me).pauseHistory;
  return (
    <div>
      <PageHeader title="Watch history" sub="Only you can see this. It's used to resume videos and improve your recommendations." action={<button className="btn-outline" disabled={!items.length} onClick={async () => { if (await ask("Clear your whole watch history?", "Clear", true)) { clear(); toast("History cleared"); } }}>Clear all</button>} />
      <div className="card mb-5 px-4 py-1"><SwitchRow label="Pause watch history (new videos aren't saved)" on={paused} onChange={(v) => setSocial({ pauseHistory: v })} /></div>
      {!items.length ? <Empty emoji="🕘" title="Nothing watched yet" text={paused ? "History is paused." : "Videos you watch show up here so you can continue where you left off."} action={<Link to="/social?tab=videos" className="btn-primary">Browse videos</Link>} /> : (
        <ul className="space-y-3">{items.map(({ p, w }) => (
          <li key={p.id} className="row-in card flex items-center gap-3 p-3">
            <div className="min-w-0 flex-1">{kindOf(p) === "video" ? <VideoCard p={p} row /> : <Link to={`/bites?p=${p.id}`} className="flex items-center gap-3"><Thumb p={p} className="aspect-[9/16] w-16 shrink-0 rounded-xl" size="text-2xl" /><span className="min-w-0"><b className="line-clamp-2 text-sm">{p.text}</b><span className="text-xs text-brown">Short · {p.userName}</span></span></Link>}<p className="mt-1 text-xs text-brown">Watched {ago(Date.parse(w.at))}{w.dur ? ` · ${Math.round(Math.min(1, w.pos / w.dur) * 100)}% watched` : ""}</p></div>
            <button type="button" className="btn-ghost !h-10 !w-10 shrink-0 !p-0" onClick={() => remove(p.id)} aria-label={`Remove ${p.title || p.text.slice(0, 30)} from history`}><Icon n="close" size={16} /></button>
          </li>))}</ul>
      )}
    </div>
  );
}

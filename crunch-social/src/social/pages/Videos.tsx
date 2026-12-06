import { useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ALL_RECIPES, CREATORS } from "../../data";
import { Icon } from "../../icons";
import { useMediaUrl } from "../../media";
import { useCatalogue, useMe, useStore } from "../../store";
import type { Post } from "../../types";
import { Avatar, Empty, Modal, PageHeader, UserFace, ask, toast } from "../../ui";
import { ago, featuresOf, fmtCount, fmtDuration, kindOf, postTime, rankFeed, timeAgo, trending, VIDEO_CATEGORIES, visibleComments } from "../core";
import { SwitchRow, CommentsPanel, DislikeButton, FollowButton, MoreMenu, ReactionButton, RecipePanel, RichText, SaveSheet, ShareSheet, shareOf, Thumb, useAuthor, useVisiblePosts, VideoCard, VideoRow } from "../kit";
import { ShortsShelf } from "./Home";
import { CrunchLink } from "../crunch";
import { ingIdOf } from "../slice";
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
        <Link to="/history" className="pick inline-flex items-center gap-1.5"><Icon n="history" size={15} /> History</Link>
      </div></div>
      {!list.length ? <Empty emoji="🎬" title={`No ${cat.toLowerCase()} videos yet`} action={<button className="btn-primary" onClick={onCreate}>Upload one</button>} /> : <>
        {featured && <Link to={`/watch/${featured.id}`} className="group card mb-9 grid overflow-hidden md:grid-cols-[1.5fr_1fr]">
          <div className="relative aspect-video overflow-hidden"><Thumb p={featured} className="h-full w-full transition-transform duration-700 [transition-timing-function:var(--ease-spring)] group-hover:scale-[1.03]" /><span className="absolute inset-0 grid place-items-center"><span className="grid h-16 w-16 place-items-center rounded-full glass-dark"><Icon n="play" size={28} fill /></span></span>{featured.duration ? <span className="absolute bottom-3 right-3 rounded-md bg-[#000]/75 px-1.5 py-0.5 text-xs font-bold text-[#fff]">{fmtDuration(featured.duration)}</span> : null}</div>
          <div className="flex flex-col justify-center p-5 md:p-7"><span className="text-xs font-bold uppercase tracking-[0.14em] text-orange-dark">Featured{featured.category ? ` · ${featured.category}` : ""}</span><h2 className="h-display mt-1 text-2xl md:text-3xl">{featured.title || featured.text}</h2><p className="mt-2 line-clamp-3 text-sm text-brown">{featured.text}</p><p className="mt-3 text-xs text-brown">{featured.userName} · {fmtCount(featured.views ?? 0)} views · {timeAgo(postTime(featured))}</p></div>
        </Link>}
        <Row title="Continue watching" items={take(cont)} to="/history" />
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
  const watch = useStore((s) => (id ? s.watch[id] : undefined)); const setWatch = useStore((s) => s.setWatch); const recordView = useStore((s) => s.recordView);
  const saved = useStore((s) => (id ? s.savedPosts.includes(id) : false));
  const src = useMediaUrl(p?.media?.id); const poster = useMediaUrl(p?.thumb); const captions = useMediaUrl(p?.captionsId);
  const [desc, setDesc] = useState(false); const [panel, setPanel] = useState(false); const [comments, setComments] = useState(false); const [share, setShare] = useState(false); const [save, setSave] = useState(false);
  const player = useRef<PlayerHandle>(null); const [startAt] = useState(() => watch?.pos ?? 0);
  const author = useAuthor(p?.userId ?? "", { name: p?.userName, emoji: p?.userEmoji });
  const subs = useSubscriberCount(p?.userId ?? "");
  const r = p?.recipeId ? cat.find((x) => x.id === p.recipeId) : undefined; const recipe = r && (r.status === "published" || r.creatorId === me.id) ? r : undefined;
  const related = useMemo(() => {
    if (!p) return [];
    const f = new Set(featuresOf(p, recipeOf(p.recipeId)).filter((x) => !x.startsWith("k:")));
    return visible.filter((x) => x.id !== p.id && kindOf(x) === "video" && x.media).map((x) => ({ x, s: featuresOf(x, recipeOf(x.recipeId)).filter((k) => f.has(k)).length * 2 + (x.userId === p.userId ? 3 : 0) + Math.log1p(x.views ?? 0) * 0.3 })).sort((a, b) => b.s - a.s).map((r) => r.x).slice(0, 12);
  }, [p, visible]);
  const shorts = visible.filter((x) => p && kindOf(x) === "short" && x.media && x.id !== p.id).slice(0, 8);
  if (!p || kindOf(p) !== "video" || !visible.some((x) => x.id === p.id)) return <div className="px-3 pt-16"><Empty emoji="🎬" title="Video not available" text="It may have been removed, made private, or you don't have permission to see it." action={<Link to="/?chip=videos" className="btn-dark">Browse videos</Link>} /></div>;
  const vc = visibleComments(p); const top = [...vc].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || (b.likes ?? 0) - (a.likes ?? 0))[0];
  const pill = "press inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#272727] px-3.5 text-[13px] font-semibold hover:bg-[#3f3f3f]";
  return (
    <div>
      <div className="sticky top-0 z-30 bg-[#000] pt-[env(safe-area-inset-top)]">
        <button type="button" onClick={() => (history.length > 1 ? nav(-1) : nav("/"))} className="press absolute left-2 top-[calc(env(safe-area-inset-top,0px)+0.5rem)] z-10 grid h-9 w-9 place-items-center rounded-full bg-[#00000080]" aria-label="Back"><Icon n="down" size={20} /></button>
        <Player ref={player} key={p.id} flat src={src} poster={poster} captions={captions} chapters={p.chapters} startAt={startAt} title={p.title || p.text}
          onProgress={(pos, dur) => setWatch(p.id, pos, dur)} onView={(ms, f) => recordView(p.id, ms, f)} onEnded={() => { if (related[0]) toast(`Up next: ${related[0].title || related[0].text.slice(0, 40)}`); }} />
      </div>
      <div className="px-3">
        <button type="button" onClick={() => setDesc(true)} className="block w-full pt-3 text-left">
          <h1 className="text-[18px] font-bold leading-snug">{p.title || p.text}</h1>
          <p className="mt-1 text-xs text-brown">{fmtCount(p.views ?? 0)} view{(p.views ?? 0) === 1 ? "" : "s"} · {ago(postTime(p))} {(p.hashtags ?? []).slice(0, 3).map((t) => <span key={t} className="text-[#f1f1f1]">#{t} </span>)}<b className="text-[#f1f1f1]">...more</b></p>
        </button>
        <div className="mt-3 flex items-center gap-3">
          <Link to={`/u/${p.userId}`}><Avatar emoji={author.emoji} hue={author.hue} size={36} /></Link>
          <Link to={`/u/${p.userId}`} className="flex min-w-0 items-baseline gap-2"><b className="truncate text-[15px]">{author.name}</b><span className="shrink-0 text-xs text-brown">{fmtCount(subs)}</span></Link>
          <span className="ml-auto"><FollowButton id={p.userId} small /></span>
        </div>
        <div className="no-scrollbar -mx-3 mt-3 flex gap-2 overflow-x-auto px-3 pb-1">
          <span className="inline-flex shrink-0 items-center"><ReactionButton p={p} /><DislikeButton id={p.id} /></span>
          <button type="button" className={pill} onClick={() => setShare(true)}><Icon n="share" size={17} /> Share</button>
          {recipe && <button type="button" className={pill} onClick={() => setPanel(true)}><Icon n="chefhat" size={17} /> Recipe</button>}
          <button type="button" className={pill} onClick={() => setSave(true)} aria-pressed={saved}><Icon n="bookmark" size={17} fill={saved} /> {saved ? "Saved" : "Save"}</button>
          {p.ingredients.length > 0 && <CrunchLink to={`/combiner?ing=${p.ingredients.map(ingIdOf).filter(Boolean).join(",")}`} className={pill}><Icon n="combine" size={17} /> Remix</CrunchLink>}
          <span className="shrink-0"><MoreMenu p={p} /></span>
        </div>
        <button type="button" onClick={() => setComments(true)} className="mt-3 block w-full rounded-xl bg-[#ffffff0d] p-3 text-left">
          <span className="text-[14px] font-bold">Comments <span className="font-normal text-brown">{vc.length}</span></span>
          {top ? <span className="mt-2 flex items-center gap-2 text-[13px]"><UserFace userId={top.userId} name={top.userName} size={24} /><span className="line-clamp-2">{top.text}</span></span> : <span className="mt-2 block text-[13px] text-brown">Add a comment…</span>}
        </button>
      </div>
      <div className="mt-4 px-3">
        {shorts.length > 0 && <ShortsShelf items={shorts} />}
        {related.length ? related.map((x) => <VideoRow key={x.id} p={x} />) : <p className="py-6 text-center text-sm text-brown">More videos show up here as people upload them.</p>}
      </div>

      <Modal open={desc} onClose={() => setDesc(false)} title="Description">
        <div className="space-y-4 text-sm">
          <b className="block text-base">{p.title || p.text}</b>
          <div className="grid grid-cols-3 gap-2 text-center"><div><b className="block text-lg">{p.likes}</b><span className="text-xs text-brown">Likes</span></div><div><b className="block text-lg">{fmtCount(p.views ?? 0)}</b><span className="text-xs text-brown">Views</span></div><div><b className="block text-lg">{new Date(postTime(p)).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</b><span className="text-xs text-brown">{new Date(postTime(p)).getFullYear()}</span></div></div>
          <p className="rounded-xl bg-[#ffffff0d] p-3"><RichText text={p.text} /></p>
          {p.chapters && p.chapters.length > 0 && <div><b>Chapters</b><div className="mt-2 grid gap-1.5">{p.chapters.map((c) => <button key={c.t} type="button" onClick={() => { player.current?.seek(c.t); setDesc(false); }} className="press flex items-center gap-3 rounded-lg bg-[#ffffff0d] px-3 py-2 text-left"><span className="rounded bg-[#3ea6ff26] px-1.5 py-0.5 text-xs font-bold tabular-nums text-[#3ea6ff]">{fmtDuration(c.t)}</span><span className="truncate">{c.label}</span></button>)}</div></div>}
          {recipe && <div><b>Recipe: {recipe.title}</b><p className="mt-1 text-xs text-brown">Prep {recipe.prepMin} min · Cook {recipe.cookMin} min · Serves {recipe.servings}</p>
            {(recipe.price === 0 || recipe.creatorId === me.id) && <><p className="mt-2 font-semibold">Ingredients</p><ul className="mt-1">{recipe.ingredients.map((i, k) => <li key={k} className="flex justify-between border-b border-[#ffffff14] py-1"><span>{i.name}</span><span className="text-brown">{i.amount}</span></li>)}</ul>
              {recipe.equipment.length > 0 && <p className="mt-2"><b>Equipment:</b> {recipe.equipment.join(", ")}</p>}
              <p className="mt-2 font-semibold">Instructions</p><ol className="mt-1 list-decimal space-y-1 pl-5">{recipe.steps.map((s, k) => <li key={k}>{s.text}</li>)}</ol></>}
            <button type="button" className="btn-primary mt-3" onClick={() => { setDesc(false); setPanel(true); }}><Icon n="chefhat" size={16} /> View recipe &amp; save</button></div>}
          {!recipe && p.ingredients.length > 0 && <div><b>Ingredients</b><div className="mt-1 flex flex-wrap gap-1.5">{p.ingredients.map((i) => <span key={i} className="chip">{i}</span>)}</div></div>}
          {p.equipment?.length ? <p><b>Equipment:</b> {p.equipment.join(", ")}</p> : null}
          {p.category && <p className="text-xs text-brown">Category: {p.category}</p>}
        </div>
      </Modal>
      <Modal open={comments} onClose={() => setComments(false)} title="Comments"><CommentsPanel p={p} /></Modal>
      <ShareSheet open={share} onClose={() => setShare(false)} item={shareOf(p)} postId={p.id} />
      <SaveSheet open={save} onClose={() => setSave(false)} item={{ kind: "post", id: p.id, title: p.title || p.text }} />
      <RecipePanel r={recipe} open={panel} onClose={() => setPanel(false)} />
    </div>
  );
}

/** Real follower count: sample-creator base + accounts on this device that follow. */
export function useSubscriberCount(id: string) {
  const following = useStore((s) => s.following); const by = useStore((s) => s.followingBy); const session = useStore((s) => s.session);
  const base = CREATORS.find((c) => c.id === id)?.followers ?? 0;
  return base + (following.includes(id) ? 1 : 0) + Object.entries(by).filter(([w, l]) => w !== session && l.includes(id)).length;
}

export function History() {
  const me = useMe()!; const watch = useStore((s) => s.watch); const posts = useStore((s) => s.posts); const remove = useStore((s) => s.removeWatch); const clear = useStore((s) => s.clearWatch); const setSocial = useStore((s) => s.setSocial);
  const items = Object.entries(watch).map(([id, w]) => ({ p: posts.find((x) => x.id === id), w })).filter((x): x is { p: Post; w: typeof x.w } => !!x.p).sort((a, b) => Date.parse(b.w.at) - Date.parse(a.w.at));
  const paused = prefsOf(me).pauseHistory;
  return (
    <div>
      <PageHeader title="Watch history" sub="Only you can see this. It's used to resume videos and improve your recommendations." action={<button className="btn-outline" disabled={!items.length} onClick={async () => { if (await ask("Clear your whole watch history?", "Clear", true)) { clear(); toast("History cleared"); } }}>Clear all</button>} />
      <div className="card mb-5 px-4 py-1"><SwitchRow label="Pause watch history (new videos aren't saved)" on={paused} onChange={(v) => setSocial({ pauseHistory: v })} /></div>
      {!items.length ? <Empty emoji="🕘" title="Nothing watched yet" text={paused ? "History is paused." : "Videos you watch show up here so you can continue where you left off."} action={<Link to="/?chip=videos" className="btn-primary">Browse videos</Link>} /> : (
        <ul className="space-y-3">{items.map(({ p, w }) => (
          <li key={p.id} className="row-in card flex items-center gap-3 p-3">
            <div className="min-w-0 flex-1">{kindOf(p) === "video" ? <VideoCard p={p} row /> : <Link to={`/shorts?p=${p.id}`} className="flex items-center gap-3"><Thumb p={p} className="aspect-[9/16] w-16 shrink-0 rounded-xl" size="text-2xl" /><span className="min-w-0"><b className="line-clamp-2 text-sm">{p.text}</b><span className="text-xs text-brown">Short · {p.userName}</span></span></Link>}<p className="mt-1 text-xs text-brown">Watched {ago(Date.parse(w.at))}{w.dur ? ` · ${Math.round(Math.min(1, w.pos / w.dur) * 100)}% watched` : ""}</p></div>
            <button type="button" className="btn-ghost !h-10 !w-10 shrink-0 !p-0" onClick={() => remove(p.id)} aria-label={`Remove ${p.title || p.text.slice(0, 30)} from history`}><Icon n="close" size={16} /></button>
          </li>))}</ul>
      )}
    </div>
  );
}

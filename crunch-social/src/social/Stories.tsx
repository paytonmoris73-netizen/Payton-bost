/* Stories: disappear from everyone else after 24 hours; the creator keeps an archive (Settings → Social). */
import { CrunchLink } from "./crunch";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { CREATORS } from "../data";
import { Select } from "../glass";
import { G, Icon } from "../icons";
import { useMediaUrl } from "../media";
import { ReportDialog } from "../safetyUi";
import { useCatalogue, useMe, useStore } from "../store";
import type { Story } from "../types";
import { Avatar, Modal, ask, toast } from "../ui";
import { storyLive, timeAgo } from "./core";
import { checkShort, imageToBlob, mediaId, store } from "./media";
import { recipeLink, useViewer } from "./kit";
import { prefsOf } from "./slice";

/** Live stories this person may see, grouped by author (unseen first, then people you follow). */
export function useStoryGroups() {
  const stories = useStore((s) => s.stories); const v = useViewer();
  return useMemo(() => {
    const now = Date.now();
    const ok = stories.filter((s) => storyLive(s, now) && (s.userId === v.id || (!v.blocked.includes(s.userId) && !v.blockedBy.includes(s.userId) && !v.muted.includes(s.userId) && ((s.audience === "everyone" && !v.privateIds?.includes(s.userId)) || v.following.includes(s.userId)))));
    const by = new Map<string, Story[]>();
    ok.forEach((s) => by.set(s.userId, [...(by.get(s.userId) ?? []), s]));
    const groups = [...by.entries()].map(([userId, list]) => ({ userId, list: list.sort((a, b) => Date.parse(a.at) - Date.parse(b.at)), unseen: list.some((s) => s.userId !== v.id && !s.views.includes(v.id)) }));
    return groups.sort((a, b) => Number(b.userId === v.id) - Number(a.userId === v.id) || Number(b.unseen) - Number(a.unseen) || Number(v.following.includes(b.userId)) - Number(v.following.includes(a.userId)) || Date.parse(b.list.at(-1)!.at) - Date.parse(a.list.at(-1)!.at));
  }, [stories, v]);
}

export function StoriesRow({ onNew, openUser }: { onNew: () => void; openUser: (id: string) => void }) {
  const me = useMe()!; const groups = useStoryGroups(); const mine = groups.find((g) => g.userId === me.id);
  const others = groups.filter((g) => g.userId !== me.id);
  return (
    <div className="no-scrollbar -mx-4 mb-5 flex gap-3.5 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0" role="list" aria-label="Stories">
      <div role="listitem" className="flex w-[4.6rem] shrink-0 flex-col items-center gap-1.5">
        <span className="relative">
          <button type="button" onClick={() => (mine ? openUser(me.id) : onNew())} className={`press rounded-full p-[3px] ${mine ? "story-ring" : "story-ring-off"}`} aria-label={mine ? "View your story" : "Add to your story"}><span className="block rounded-full bg-ivory p-[2px]"><Avatar emoji={me.emoji} size={58} /></span></button>
          <button type="button" onClick={onNew} className="press absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full accent-fill shadow ring-2 ring-ivory" aria-label="Add to your story"><Icon n="plus" size={14} /></button>
        </span>
        <span className="w-full truncate text-center text-[11px] font-semibold">Your story</span>
      </div>
      {others.map((g) => <StoryBubble key={g.userId} userId={g.userId} name={g.list[0].userName} emoji={g.list[0].userEmoji} unseen={g.unseen} onClick={() => openUser(g.userId)} />)}
      {others.length === 0 && <div role="listitem" className="flex min-w-[12rem] items-center rounded-[1.25rem] tile px-4 text-xs text-brown">Stories from people you follow show up here for 24 hours.</div>}
    </div>
  );
}
function StoryBubble({ name, emoji, unseen, onClick }: { userId: string; name: string; emoji: string; unseen: boolean; onClick: () => void }) {
  return (
    <div role="listitem" className="flex w-[4.6rem] shrink-0 flex-col items-center gap-1.5">
      <button type="button" onClick={onClick} className={`press rounded-full p-[3px] ${unseen ? "story-ring" : "story-ring-off"}`} aria-label={`${name}'s story${unseen ? ", new" : ""}`}><span className="block rounded-full bg-ivory p-[2px]"><Avatar emoji={emoji} size={58} /></span></button>
      <span className="w-full truncate text-center text-[11px] font-semibold">{name.split(" ")[0]}</span>
    </div>
  );
}

/* ---------- viewer ---------- */
export function StoryViewer({ order, start, onClose, archive }: { order: { userId: string; list: Story[] }[]; start: string; onClose: () => void; archive?: boolean }) {
  const me = useMe()!; const view = useStore((s) => s.viewStory); const react = useStore((s) => s.reactStory); const reply = useStore((s) => s.replyStory); const vote = useStore((s) => s.voteStory); const del = useStore((s) => s.deleteStory);
  const votes = useStore((s) => s.storyVotes); const cat = useCatalogue(); const accounts = useStore((s) => s.accounts);
  const [gi, setGi] = useState(() => Math.max(0, order.findIndex((g) => g.userId === start)));
  const [si, setSi] = useState(() => { const g = order.find((x) => x.userId === start); const k = g?.list.findIndex((s) => s.userId !== me.id && !s.views.includes(me.id)) ?? -1; return Math.max(0, k); });
  const [paused, setPaused] = useState(false); const [prog, setProg] = useState(0); const [text, setText] = useState(""); const [rep, setRep] = useState(false); const [viewers, setViewers] = useState(false);
  const g = order[gi]; const s = g?.list[si];
  const live = useStore((st) => st.stories.find((x) => x.id === s?.id)) ?? s;
  const url = useMediaUrl(s?.media?.id); const vid = useRef<HTMLVideoElement>(null); const startT = useRef(0); const acc = useRef(0); const down = useRef<{ x: number; y: number; t: number } | null>(null);
  const DUR = s?.media?.kind === "video" ? 0 : 5000;

  const next = () => { if (!g) return onClose(); if (si < g.list.length - 1) setSi(si + 1); else if (gi < order.length - 1) { setGi(gi + 1); setSi(0); } else onClose(); };
  const prev = () => { if (si > 0) setSi(si - 1); else if (gi > 0) { setGi(gi - 1); setSi(order[gi - 1].list.length - 1); } else { setProg(0); acc.current = 0; startT.current = performance.now(); } };
  useEffect(() => { if (s) view(s.id); setProg(0); acc.current = 0; startT.current = performance.now(); }, [s?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!s || s.media?.kind === "video") return;
    let raf = 0;
    const tick = () => { if (!paused) { const p = (acc.current + performance.now() - startT.current) / DUR; setProg(Math.min(1, p)); if (p >= 1) { next(); return; } } raf = requestAnimationFrame(tick); };
    if (paused) acc.current += performance.now() - startT.current; else startT.current = performance.now();
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [s?.id, paused]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const v = vid.current; if (!v) return; if (paused) v.pause(); else v.play().catch(() => undefined); }, [paused, url]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest("input")) return; if (e.key === "Escape") onClose(); if (e.key === "ArrowRight") next(); if (e.key === "ArrowLeft") prev(); if (e.key === " ") { e.preventDefault(); setPaused((p) => !p); } };
    window.addEventListener("keydown", k); const h = document.documentElement; const was = h.style.overflow; h.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); h.style.overflow = was; };
  });
  if (!g || !s || !live) return null;
  const mine = s.userId === me.id; const recipe = s.recipeId ? cat.find((r) => r.id === s.recipeId) : undefined;
  const myVote = votes[s.id]; const pv = live.poll; const total = pv ? pv.votes.a + pv.votes.b : 0;
  const send = (t: string) => { const err = reply(s.id, t); if (err) return toast(err, "err"); toast("Reply sent in Messages"); setText(""); };

  return createPortal(
    <div className="backdrop-in fixed inset-0 z-[85] grid place-items-center bg-[#0c0906]" role="dialog" aria-modal="true" aria-label={`${s.userName}'s story`}>
      <div className="relative h-full w-full overflow-hidden md:h-[min(92vh,860px)] md:w-auto md:aspect-[9/16] md:rounded-[1.75rem]" style={{ "--h": s.hue } as CSSProperties}
        onPointerDown={(e) => { if ((e.target as HTMLElement).closest("button,a,input,form")) return; down.current = { x: e.clientX, y: e.clientY, t: Date.now() }; setPaused(true); }}
        onPointerUp={(e) => {
          const d = down.current; down.current = null; setPaused(false); if (!d) return;
          if (e.clientY - d.y > 90) return onClose();
          if (Date.now() - d.t < 250) { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); if (e.clientX - r.left < r.width / 3) prev(); else next(); }
        }}>
        {s.media?.kind === "video" ? (url ? <video ref={vid} key={url} src={url} className="absolute inset-0 h-full w-full object-cover" autoPlay playsInline onTimeUpdate={(e) => { const v = e.currentTarget; if (v.duration) setProg(v.currentTime / v.duration); }} onEnded={next} /> : <div className="bite-ph absolute inset-0" />)
          : s.media?.kind === "image" ? (url ? <img src={url} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} /> : <div className="bite-ph absolute inset-0" />)
          : <div className="story-text-bg absolute inset-0" />}
        <div className="bite-shade pointer-events-none absolute inset-0" aria-hidden />
        {/* progress */}
        <div className="absolute inset-x-3 top-[calc(env(safe-area-inset-top,0px)+0.6rem)] flex gap-1">{g.list.map((x, k) => <span key={x.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-[#fff]/30"><span className="block h-full origin-left bg-[#fff]" style={{ transform: `scaleX(${k < si ? 1 : k === si ? prog : 0})` }} /></span>)}</div>
        <div className="absolute inset-x-3 top-[calc(env(safe-area-inset-top,0px)+1.3rem)] flex items-center gap-2.5 text-[#fff]">
          <Link to={`/u/${s.userId}`} onClick={onClose}><Avatar emoji={s.userEmoji} size={36} /></Link>
          <span className="min-w-0 flex-1 leading-tight"><b className="block truncate text-sm drop-shadow">{s.userName}</b><span className="text-xs opacity-80">{timeAgo(Date.parse(s.at))}{!storyLive(s) && " · Archived"}{paused && " · Paused"}</span></span>
          {mine ? <button type="button" onClick={async () => { setPaused(true); if (await ask("Delete this story?", "Delete", true)) { del(s.id); onClose(); } else setPaused(false); }} className="press grid h-9 w-9 place-items-center rounded-full bg-[#fff]/15" aria-label="Delete story"><Icon n="close" size={16} /></button>
            : <button type="button" onClick={() => { setPaused(true); setRep(true); }} className="press rounded-full bg-[#fff]/15 px-3 py-1.5 text-xs font-semibold">Report</button>}
          <button type="button" onClick={onClose} className="press grid h-9 w-9 place-items-center rounded-full bg-[#fff]/15" aria-label="Close stories"><G g="✕" size={15} /></button>
        </div>

        {/* stickers + caption */}
        {s.stickers.map((st, k) => <span key={k} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-5xl drop-shadow-lg" style={{ left: `${st.x * 100}%`, top: `${st.y * 100}%` }} aria-hidden>{st.emoji}</span>)}
        {!s.media && s.caption && <p className="absolute inset-x-8 top-1/2 -translate-y-1/2 text-center text-2xl font-bold leading-snug text-[#fff] drop-shadow">{s.caption}</p>}
        <div className="absolute inset-x-4 bottom-[calc(env(safe-area-inset-bottom,0px)+5.5rem)] space-y-2 text-[#fff]">
          {s.media && s.caption && <p className="rounded-2xl bg-[#000]/35 px-3 py-2 text-center text-sm font-semibold backdrop-blur-sm">{s.caption}</p>}
          {pv && <div className="rounded-[1.2rem] bg-[#fff] p-3 text-[#25231F] shadow-xl"><b className="block text-center text-sm">{pv.q}</b><div className="mt-2 grid grid-cols-2 gap-2">{(["a", "b"] as const).map((k) => { const pct = total ? Math.round((pv.votes[k] / total) * 100) : 0; return <button key={k} type="button" disabled={!!myVote || mine} onClick={() => vote(s.id, k)} className={`press relative overflow-hidden rounded-xl border px-2 py-2 text-sm font-bold ${myVote === k ? "border-orange" : "border-[#25231F]/15"}`}>{(myVote || mine) && <span className="absolute inset-y-0 left-0 bg-orange/30" style={{ width: `${pct}%` }} />}<span className="relative">{pv[k]}{(myVote || mine) ? ` · ${pct}%` : ""}</span></button>; })}</div>{mine && <p className="mt-1 text-center text-[11px] opacity-70">{total} vote{total === 1 ? "" : "s"}</p>}</div>}
          {s.mentions.length > 0 && <div className="flex flex-wrap justify-center gap-1.5">{s.mentions.map((m) => <Link key={m.id} to={`/u/${m.id}`} onClick={onClose} className="rounded-full bg-[#fff]/90 px-3 py-1 text-xs font-bold text-[#25231F]">@{m.name}</Link>)}</div>}
          {recipe && <CrunchLink to={recipeLink(recipe)} onClick={onClose} className="mx-auto flex max-w-xs items-center gap-2.5 rounded-[1.1rem] bg-[#fff] p-2.5 text-[#25231F] shadow-xl"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#f6eedf] text-2xl">{recipe.emoji}</span><span className="min-w-0 flex-1"><b className="block truncate text-sm">{recipe.title}</b><span className="text-[11px] opacity-70">Recipe · tap to open</span></span></CrunchLink>}
          {s.comboIngredients?.length ? <CrunchLink to={`/combiner?ing=${s.comboIngredients.join(",")}`} onClick={onClose} className="mx-auto flex max-w-xs items-center gap-2.5 rounded-[1.1rem] bg-[#fff] p-2.5 text-[#25231F] shadow-xl"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#f6eedf]"><Icon n="combine" /></span><span className="min-w-0 flex-1"><b className="block text-sm">Food combination</b><span className="text-[11px] opacity-70">Open in the Food Combiner</span></span></CrunchLink> : null}
        </div>

        {/* footer */}
        <div className="absolute inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))]">
          {mine ? (
            <button type="button" onClick={() => { setPaused(true); setViewers(true); }} className="press flex items-center gap-2 rounded-full bg-[#fff]/15 px-4 py-2.5 text-sm font-semibold text-[#fff]"><Icon n="people" size={17} /> {live.views.length} viewer{live.views.length === 1 ? "" : "s"}{live.reactions.length ? ` · ${live.reactions.map((r) => r.emoji).slice(0, 5).join("")}` : ""}</button>
          ) : archive ? null : (
            <div className="flex items-center gap-2">
              <form className="flex-1" onSubmit={(e) => { e.preventDefault(); if (text.trim()) send(text); }}><input value={text} onChange={(e) => setText(e.target.value)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)} placeholder={`Reply to ${s.userName.split(" ")[0]}…`} maxLength={500} aria-label="Reply to story" className="w-full rounded-full border border-[#fff]/40 bg-[#000]/25 px-4 py-2.5 text-sm text-[#fff] placeholder:text-[#fff]/70 outline-none backdrop-blur-sm focus:border-[#fff]" /></form>
              {["😋", "🔥", "👏"].map((em) => <button key={em} type="button" onClick={() => { react(s.id, em); toast(`Reacted ${em}`); }} className="press grid h-11 w-11 place-items-center rounded-full bg-[#fff]/15 text-xl" aria-label={`React ${em}`}>{em}</button>)}
            </div>
          )}
        </div>
      </div>
      <ReportDialog open={rep} onClose={() => { setRep(false); setPaused(false); }} kind="story" targetId={s.id} title="Report story" />
      <Modal open={viewers} onClose={() => { setViewers(false); setPaused(false); }} title="Viewers">
        {live.views.length === 0 ? <p className="py-4 text-center text-sm text-brown">No one has viewed this yet.</p> : <ul className="space-y-2">{live.views.map((id) => { const a = accounts.find((x) => x.id === id); const r = live.reactions.find((x) => x.userId === id); return <li key={id} className="flex items-center gap-3"><Avatar emoji={a?.emoji ?? "🍳"} size={36} /><b className="flex-1 text-sm">{a?.name ?? "Crunch cook"}</b>{r && <span className="text-xl">{r.emoji}</span>}</li>; })}</ul>}
      </Modal>
    </div>, document.body);
}

/* ---------- composer ---------- */
const STICKERS = ["😋", "🔥", "🤤", "👨‍🍳", "🍕", "🌮", "🍜", "🍰", "🥑", "🌶️", "⭐", "💯", "❤️", "🧂"];
const BGS = [24, 340, 200, 110, 270, 42];
export function StoryComposer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const me = useMe()!; const add = useStore((s) => s.addStory); const cat = useCatalogue(); const combos = useStore((s) => s.combos); const accounts = useStore((s) => s.accounts);
  const [file, setFile] = useState<{ kind: "image" | "video"; blob: Blob; url: string } | null>(null); const [rules, setRules] = useState(false);
  const [caption, setCaption] = useState(""); const [hue, setHue] = useState(24); const [stickers, setStickers] = useState<Story["stickers"]>([]);
  const [poll, setPoll] = useState({ on: false, q: "", a: "Yes", b: "No" }); const [mentions, setMentions] = useState<Story["mentions"]>([]); const [mq, setMq] = useState("");
  const [recipeId, setRecipeId] = useState(""); const [comboId, setComboId] = useState(""); const [aud, setAud] = useState<"everyone" | "followers">("everyone"); const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null); const stage = useRef<HTMLDivElement>(null); const dragI = useRef<number | null>(null);
  useEffect(() => () => { if (file) URL.revokeObjectURL(file.url); }, [file]);
  const reset = () => { setFile(null); setCaption(""); setStickers([]); setPoll({ on: false, q: "", a: "Yes", b: "No" }); setMentions([]); setRecipeId(""); setComboId(""); setRules(false); };
  const choose = async (f?: File) => {
    if (!f) return;
    try { if (f.type.startsWith("video/")) { await checkShort(f); setFile({ kind: "video", blob: f, url: URL.createObjectURL(f) }); } else { const b = await imageToBlob(f, 1440); setFile({ kind: "image", blob: b, url: URL.createObjectURL(b) }); } }
    catch (e) { toast((e as Error).message, "err"); }
  };
  const people = mq.trim() ? [...accounts.filter((a) => a.id !== me.id).map((a) => ({ id: a.id, name: a.name, emoji: a.emoji })), ...CREATORS.map((c) => ({ id: c.id, name: c.name, emoji: c.emoji }))].filter((p) => p.name.toLowerCase().includes(mq.toLowerCase()) && !mentions.some((m) => m.id === p.id)).slice(0, 4) : [];
  const post = async () => {
    if (!file && !caption.trim()) return toast("Add a photo, a video or some text.", "err");
    if (poll.on && (!poll.q.trim() || !poll.a.trim() || !poll.b.trim())) return toast("Finish your poll or turn it off.", "err");
    setBusy(true);
    let media: Story["media"];
    try { if (file) { media = { kind: file.kind, id: mediaId() }; await store(media.id, file.blob); } }
    catch (e) { setBusy(false); return toast((e as Error).message, "err"); }
    const combo = combos.find((c) => c.id === comboId);
    const err = add({ media, hue, caption: caption.trim(), stickers, poll: poll.on ? { q: poll.q.trim(), a: poll.a.trim(), b: poll.b.trim(), votes: { a: 0, b: 0 } } : undefined, mentions, recipeId: recipeId || undefined, comboIngredients: combo?.items.map((i) => i.id), audience: aud });
    setBusy(false);
    if (err) return toast(err, "err");
    toast("Added to your story"); reset(); onClose();
  };
  const moveSticker = (e: React.PointerEvent) => {
    if (dragI.current === null || !stage.current) return; const r = stage.current.getBoundingClientRect();
    const x = Math.max(0.05, Math.min(0.95, (e.clientX - r.left) / r.width)), y = Math.max(0.05, Math.min(0.95, (e.clientY - r.top) / r.height));
    setStickers((s) => s.map((st, k) => (k === dragI.current ? { ...st, x, y } : st)));
  };
  return (
    <Modal open={open} onClose={onClose} title="New story" wide>
      <div className="grid gap-5 md:grid-cols-[15rem_1fr]">
        <div ref={stage} onPointerMove={moveSticker} onPointerUp={() => { dragI.current = null; }} className="relative mx-auto aspect-[9/16] w-full max-w-[15rem] touch-none overflow-hidden rounded-[1.5rem] shadow-[var(--lift-2)]" style={{ "--h": hue } as CSSProperties}>
          {file ? (file.kind === "video" ? <video src={file.url} className="absolute inset-0 h-full w-full object-cover" muted autoPlay loop playsInline /> : <img src={file.url} alt="Story preview" className="absolute inset-0 h-full w-full object-cover" />) : <div className="story-text-bg absolute inset-0" />}
          {!file && <p className="absolute inset-x-4 top-1/2 -translate-y-1/2 text-center text-lg font-bold text-[#fff] drop-shadow">{caption || "Type something…"}</p>}
          {file && caption && <p className="absolute inset-x-3 bottom-16 rounded-xl bg-[#000]/35 px-2 py-1.5 text-center text-xs font-semibold text-[#fff]">{caption}</p>}
          {poll.on && <div className="absolute inset-x-3 bottom-3 rounded-xl bg-[#fff] p-2 text-center text-[11px] font-bold text-[#25231F]">{poll.q || "Your question"}<div className="mt-1 grid grid-cols-2 gap-1"><span className="rounded-lg border border-[#25231F]/15 py-1">{poll.a}</span><span className="rounded-lg border border-[#25231F]/15 py-1">{poll.b}</span></div></div>}
          {stickers.map((st, k) => <button key={k} type="button" onPointerDown={(e) => { e.preventDefault(); dragI.current = k; }} onDoubleClick={() => setStickers(stickers.filter((_, j) => j !== k))} className="absolute -translate-x-1/2 -translate-y-1/2 cursor-grab text-4xl drop-shadow-lg active:cursor-grabbing" style={{ left: `${st.x * 100}%`, top: `${st.y * 100}%` }} aria-label={`Sticker ${st.emoji}. Drag to move, double-click to remove`}>{st.emoji}</button>)}
          {file && <button type="button" onClick={() => setFile(null)} className="press absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full glass-dark" aria-label="Remove photo or video"><G g="✕" size={13} /></button>}
        </div>
        <div className="min-w-0 space-y-3">
          {!file && <>
            <label className="flex items-start gap-2 rounded-xl bg-orange-light/40 p-2.5 text-xs"><input type="checkbox" checked={rules} onChange={(e) => setRules(e.target.checked)} className="mt-0.5" /><span>My photo or video shows <b>food or cooking</b>, it's mine or I have permission, and it has <b>no nudity, violence or hateful content</b>.</span></label>
            <div className="flex gap-2"><button type="button" className={`btn-ghost flex-1 ${rules ? "" : "opacity-50"}`} onClick={() => (rules ? fileRef.current?.click() : toast("Tick the photo and video rules box first.", "err"))}><Icon n="camera" size={17} /> Photo or video</button></div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime" capture="environment" className="sr-only" disabled={!rules} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; choose(f); }} />
            <div><span className="label">Or a text story · background</span><div className="flex gap-2">{BGS.map((h) => <button key={h} type="button" onClick={() => setHue(h)} aria-pressed={hue === h} aria-label={`Background ${h}`} className={`story-text-bg h-9 w-9 rounded-full ${hue === h ? "ring-2 ring-charcoal ring-offset-2 ring-offset-ivory" : ""}`} style={{ "--h": h } as CSSProperties} />)}</div></div>
          </>}
          <div><label className="label" htmlFor="st-cap">Caption</label><input id="st-cap" className="input" value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={200} placeholder="What's cooking?" /></div>
          <div><span className="label">Stickers <span className="font-normal normal-case text-brown">(drag on the preview to place)</span></span><div className="flex flex-wrap gap-1.5">{STICKERS.map((e) => <button key={e} type="button" onClick={() => stickers.length < 8 && setStickers([...stickers, { emoji: e, x: 0.5, y: 0.35 + (stickers.length % 4) * 0.08 }])} className="tile press grid h-10 w-10 place-items-center rounded-[0.9rem] text-xl" aria-label={`Add ${e} sticker`}>{e}</button>)}</div></div>
          <div className="rounded-[1.1rem] tile p-3">
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={poll.on} onChange={(e) => setPoll({ ...poll, on: e.target.checked })} /> Add a poll</label>
            {poll.on && <div className="rise-in mt-2 space-y-2"><input className="input" placeholder="Ask something… e.g. Spicy or mild?" value={poll.q} onChange={(e) => setPoll({ ...poll, q: e.target.value })} maxLength={80} aria-label="Poll question" /><div className="grid grid-cols-2 gap-2"><input className="input" value={poll.a} onChange={(e) => setPoll({ ...poll, a: e.target.value })} maxLength={24} aria-label="Option A" /><input className="input" value={poll.b} onChange={(e) => setPoll({ ...poll, b: e.target.value })} maxLength={24} aria-label="Option B" /></div></div>}
          </div>
          <div><span className="label">Mention people</span><div className="mb-1 flex flex-wrap gap-1.5">{mentions.map((m) => <button key={m.id} type="button" className="chip bg-orange-light" onClick={() => setMentions(mentions.filter((x) => x.id !== m.id))}>@{m.name} <G g="✕" /></button>)}</div><input className="input" placeholder="Search people…" value={mq} onChange={(e) => setMq(e.target.value)} aria-label="Mention people" /><div className="mt-1 flex flex-wrap gap-1.5">{people.map((p) => <button key={p.id} type="button" className="chip" onClick={() => { setMentions([...mentions, { id: p.id, name: p.name }]); setMq(""); }}>{p.emoji} {p.name}</button>)}</div></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Share a recipe" value={recipeId} onChange={setRecipeId} options={[{ value: "", label: "None" }, ...cat.filter((r) => r.status === "published").slice(0, 60).map((r) => ({ value: r.id, label: `${r.emoji} ${r.title}` }))]} />
            <Select label="Share a food combination" value={comboId} onChange={setComboId} options={[{ value: "", label: combos.length ? "None" : "No saved combinations yet" }, ...combos.map((c) => ({ value: c.id, label: c.name }))]} />
          </div>
          <Select label="Who can see it" value={aud} onChange={setAud} options={[{ value: "everyone", label: "Everyone" }, { value: "followers", label: "People who follow me" }]} />
          <p className="text-xs text-brown">Stories disappear after 24 hours. {prefsOf(me).archiveStories ? "You'll still see them in your private story archive." : "Story archive is off in Social settings, so they'll be deleted."}</p>
          <button type="button" className="btn-primary w-full" onClick={post} disabled={busy}>{busy ? "Posting…" : "Share to story"}</button>
        </div>
      </div>
    </Modal>
  );
}

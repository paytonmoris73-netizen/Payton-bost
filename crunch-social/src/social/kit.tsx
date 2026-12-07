/* Crunch Social building blocks shared by Shorts, Videos, Posts, Communities and Profiles. */
import { CrunchLink } from "./crunch";
import { memo, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { CREATORS } from "../data";
import { totalMin } from "../engine";
import { G, Icon } from "../icons";
import { useMediaUrl } from "../media";
import { photoFor } from "../photos";
import { ReportDialog } from "../safetyUi";
import { ageOf, useCatalogue, useMe, useStore } from "../store";
import type { Comment, Post, Reaction, Recipe, SavedCollection } from "../types";
import { Avatar, Bump, Cover, Modal, toast, UserFace, ask } from "../ui";
import { Segmented, Switch } from "../glass";
import { ago, canSee, fmtCount, fmtDuration, kindOf, postTime, timeAgo, tokenize, visibleComments, type Viewer } from "./core";
import { COMMUNITIES } from "./seed";
import { ingIdOf, prefsOf } from "./slice";

/* ---------- viewer, authors, links ---------- */
export function useViewer(): Viewer {
  const me = useMe()!; const following = useStore((s) => s.following); const blocks = useStore((s) => s.blocks); const mutes = useStore((s) => s.mutes); const accounts = useStore((s) => s.accounts);
  const privateKey = accounts.filter((a) => a.social?.privateAccount || !a.privacy.publicProfile).map((a) => a.id).join(",");
  return useMemo(() => ({
    privateIds: privateKey ? privateKey.split(",") : [],
    id: me.id, age: ageOf(me), following, admin: me.role === "admin",
    blocked: blocks[me.id] ?? [], muted: mutes[me.id] ?? [],
    blockedBy: Object.entries(blocks).filter(([, v]) => v.includes(me.id)).map(([k]) => k),
  }), [me, following, blocks, mutes, privateKey]);
}
/** Posts this person may see (privacy, blocks, mutes, audience, moderation). */
export function useVisiblePosts(opts: { includeMuted?: boolean } = {}): Post[] {
  const posts = useStore((s) => s.posts); const v = useViewer(); const inc = !!opts.includeMuted;
  return useMemo(() => posts.filter((p) => canSee(p, v, { includeMuted: inc })), [posts, v, inc]);
}
export interface Author { id: string; name: string; handle: string; emoji: string; hue: number; bio: string; verified: boolean; local: boolean }
export function useAuthor(id: string, fallback?: { name?: string; emoji?: string }): Author {
  const acct = useStore((s) => s.accounts.find((a) => a.id === id));
  const c = CREATORS.find((x) => x.id === id);
  if (c) return { id, name: c.name, handle: c.handle, emoji: c.emoji, hue: c.hue, bio: c.bio, verified: !!c.verified, local: false };
  return { id, name: acct?.name ?? fallback?.name ?? "Crunch cook", handle: acct?.handle ?? "@cook", emoji: acct?.emoji ?? fallback?.emoji ?? "🍳", hue: [...(acct?.name ?? "c")].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 360, 20), bio: acct?.bio ?? "", verified: false, local: !!acct };
}
export const linkOf = (p: Pick<Post, "id" | "kind" | "media">) => (kindOf(p) === "video" ? `/watch/${p.id}` : kindOf(p) === "short" ? `/shorts?p=${p.id}` : `/p/${p.id}`);
export const recipeLink = (r: Pick<Recipe, "id" | "price" | "bundleOf">) => (r.price > 0 || r.bundleOf ? `/marketplace/${r.id}` : `/recipe/${r.id}`);
export function absUrl(path: string) { return location.origin + (import.meta.env.VITE_HASH_ROUTER ? "/#" : "") + path; }
export const kindLabel = (p: Post) => ({ short: "Short", video: "Video", post: "Post" })[kindOf(p)];

export function Verified({ size = 14 }: { size?: number }) {
  return <span role="img" className="inline-grid shrink-0 place-items-center rounded-full accent-fill" style={{ width: size, height: size }} title="Verified creator" aria-label="Verified"><Icon n="check" size={size - 4} /></span>;
}

/** #tags -> search, @mentions -> profile. */
export function RichText({ text, className = "" }: { text: string; className?: string }) {
  const accounts = useStore((s) => s.accounts);
  return (
    <span className={`whitespace-pre-line break-words ${className}`}>
      {tokenize(text).map((t, i) => {
        if (t.t === "tag") return <Link key={i} to={`/search?q=${encodeURIComponent("#" + t.v)}`} className="hit font-semibold text-orange-dark hover:underline">#{t.v}</Link>;
        if (t.t === "mention") {
          const h = "@" + t.v.toLowerCase(); const who = accounts.find((a) => a.handle.toLowerCase() === h) ?? CREATORS.find((c) => c.handle.toLowerCase() === h);
          return who ? <Link key={i} to={`/u/${who.id}`} className="hit font-semibold text-orange-dark hover:underline">@{t.v}</Link> : <span key={i}>@{t.v}</span>;
        }
        return <span key={i}>{t.v}</span>;
      })}
    </span>
  );
}

/* ---------- media ---------- */
export function StoredImg({ id, className = "", alt = "", fit = "cover" }: { id?: string; className?: string; alt?: string; fit?: "cover" | "contain" }) {
  const url = useMediaUrl(id); const [ok, setOk] = useState(false);
  return (
    <span className={`relative block overflow-hidden ${className}`}>
      {!ok && <span className="skeleton absolute inset-0" aria-hidden />}
      {url && <img src={url} alt={alt} loading="lazy" decoding="async" onLoad={() => setOk(true)} className={`h-full w-full ${fit === "cover" ? "object-cover" : "object-contain"} transition-opacity duration-300 ${ok ? "opacity-100" : "opacity-0"}`} draggable={false} />}
    </span>
  );
}
/** Best still for any item: custom thumbnail, photo, first carousel image, video frame, recipe photo, then the emoji plate. */
export function Thumb({ p, className = "", size = "text-6xl" }: { p: Post; className?: string; size?: string }) {
  const still = p.thumb ?? (p.media?.kind === "image" ? p.media.id : p.images?.[0]?.id);
  const vid = useMediaUrl(!still && p.media?.kind === "video" ? p.media.id : undefined);
  if (still) return <StoredImg id={still} className={className} />;
  if (p.media?.kind === "video") return vid ? <span className={`relative block overflow-hidden bg-[#120c08] ${className}`}><video src={vid + "#t=0.1"} className="h-full w-full object-cover" muted playsInline preload="metadata" /></span> : <span className={`bite-ph block ${className}`} style={{ "--h": p.hue } as CSSProperties} />;
  const photo = photoFor(p.id) ?? (p.recipeId ? photoFor(p.recipeId) : undefined);
  return <Cover emoji={p.emoji} hue={p.hue} className={className} size={size} photo={photo} />;
}

/** Fires once when an element is mostly on screen (impressions, lazy video). */
export function useInView<T extends Element>(onFirst?: () => void, threshold = 0.6) {
  const ref = useRef<T>(null); const [inView, setIn] = useState(false); const fired = useRef(false);
  useEffect(() => {
    const el = ref.current; if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => { setIn(e.isIntersecting); if (e.isIntersecting && !fired.current) { fired.current = true; onFirst?.(); } }, { threshold });
    io.observe(el); return () => io.disconnect();
  }, [threshold]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ref, inView };
}

/* ---------- follow ---------- */
export function FollowButton({ id, small, dark }: { id: string; small?: boolean; dark?: boolean }) {
  const me = useMe()!; const following = useStore((s) => s.following.includes(id)); const requested = useStore((s) => s.followRequests.some((r) => r.from === me.id && r.to === id));
  const toggle = useStore((s) => s.toggleFollow); const cancel = useStore((s) => s.cancelRequest);
  if (id === me.id) return null;
  const cls = small ? "!px-3 !py-1.5 !text-xs" : "";
  const onClick = (e: React.MouseEvent) => { e.preventDefault(); e.stopPropagation(); if (requested) { cancel(id); toast("Follow request cancelled"); } else toggle(id); };
  return <button type="button" onClick={onClick} aria-pressed={following} className={`${following || requested ? (dark ? "press rounded-full bg-[#fff]/20 px-3 py-1.5 text-xs font-bold text-[#fff]" : "btn-ghost") : dark ? "press rounded-full bg-[#fff] px-3 py-1.5 text-xs font-bold text-[#25231F]" : "btn-dark"} ${cls}`}><Bump on={following || requested}>{following ? "Subscribed" : requested ? "Requested" : "Subscribe"}</Bump></button>;
}

/* ---------- reactions ---------- */
export const REACTIONS: { id: Reaction; emoji: string; label: string }[] = [
  { id: "like", emoji: "❤️", label: "Like" }, { id: "love", emoji: "😍", label: "Love" }, { id: "interesting", emoji: "🤔", label: "Interesting" },
  { id: "helpful", emoji: "🙌", label: "Helpful" }, { id: "creative", emoji: "🎨", label: "Creative" },
];
/** Tap to like; press and hold (or the small arrow) for more reactions. */
export function ReactionButton({ p, vertical, dark }: { p: Post; vertical?: boolean; dark?: boolean }) {
  const mine = useStore((s) => s.reactions[p.id] ?? (s.likedPosts.includes(p.id) ? "like" : undefined));
  const react = useStore((s) => s.react); const [open, setOpen] = useState(false); const timer = useRef<number>(); const held = useRef(false); const box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!open) return; const h = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false); document.addEventListener("pointerdown", h); return () => document.removeEventListener("pointerdown", h); }, [open]);
  const r = REACTIONS.find((x) => x.id === mine);
  const top = Object.entries(p.reactions ?? {}).filter(([, n]) => (n ?? 0) > 0).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0)).slice(0, 3).map(([k]) => REACTIONS.find((x) => x.id === k)?.emoji);
  const down = () => { held.current = false; timer.current = window.setTimeout(() => { held.current = true; setOpen(true); navigator.vibrate?.(8); }, 380); };
  const up = () => { clearTimeout(timer.current); };
  const click = () => { if (held.current) { held.current = false; return; } react(p.id, mine ? null : "like"); };
  const pickerPos = vertical ? "right-full top-1/2 mr-2 -translate-y-1/2" : "bottom-full left-0 mb-2";
  return (
    <div ref={box} className={`relative ${vertical ? "" : "inline-flex items-center"}`}>
      <button type="button" onPointerDown={down} onPointerUp={up} onPointerLeave={up} onContextMenu={(e) => e.preventDefault()} onClick={click} aria-pressed={!!mine} aria-label={`${r ? r.label + "d" : "Like"}, ${p.likes}`}
        className={vertical ? "press flex select-none flex-col items-center gap-1 text-[11px] font-semibold" : "pick select-none"}>
        {vertical ? <span className={`bite-btn grid h-12 w-12 place-items-center rounded-full ${mine ? "on" : ""}`}><Bump on={mine}>{r && r.id !== "like" ? <span className="text-2xl leading-none">{r.emoji}</span> : <Icon n="thumb" size={24} fill={!!mine} />}</Bump></span>
          : <span className="inline-flex items-center gap-1.5"><Bump on={mine} className={mine ? "text-orange-dark" : ""}>{r && r.id !== "like" ? <span className="text-base leading-none">{r.emoji}</span> : <Icon n="thumb" size={17} fill={!!mine} />}</Bump>{fmtCount(p.likes)}</span>}
        {!vertical && top.length > 1 && <span className="-ml-0.5 text-xs" aria-hidden>{top.join("")}</span>}
        {vertical && fmtCount(p.likes)}
      </button>
      {!vertical && <button type="button" onClick={() => setOpen(!open)} className={`press -ml-1.5 grid h-8 w-8 place-items-center ${dark ? "text-[#fff]/80" : "text-brown"}`} aria-label="More reactions" aria-expanded={open}><Icon n="up" size={13} /></button>}
      {open && (
        <div role="menu" aria-label="Reactions" className={`pop-in absolute z-30 flex gap-1 rounded-full glass-thick p-1.5 shadow-[var(--lift-2)] ${pickerPos}`}>
          {REACTIONS.map((x, i) => <button key={x.id} type="button" role="menuitem" title={x.label} aria-label={x.label} onClick={() => { react(p.id, mine === x.id ? null : x.id); setOpen(false); }} className={`react-pick press grid h-10 w-10 place-items-center rounded-full text-[1.4rem] ${mine === x.id ? "sel-fill" : ""}`} style={{ animationDelay: `${i * 30}ms` }}>{x.emoji}</button>)}
        </div>
      )}
    </div>
  );
}

/* ---------- share / save ---------- */
type Shareable = { kind: "post" | "short" | "video" | "recipe" | "combo"; id: string; title: string; emoji: string; path: string };
export const shareOf = (p: Post): Shareable => ({ kind: kindOf(p) === "post" ? "post" : kindOf(p), id: p.id, title: (p.title || p.text).slice(0, 60), emoji: p.emoji, path: linkOf(p) });
export function ShareSheet({ item, open, onClose, postId }: { item: Shareable; open: boolean; onClose: () => void; postId?: string }) {
  const me = useMe()!; const threads = useStore((s) => s.threads); const accounts = useStore((s) => s.accounts); const openThread = useStore((s) => s.openThread); const send = useStore((s) => s.send); const recordShare = useStore((s) => s.recordShare);
  const [q, setQ] = useState(""); const [picked, setPicked] = useState<string[]>([]); const [note, setNote] = useState("");
  const people = useMemo(() => {
    const out = new Map<string, { id: string; name: string; emoji: string; sub: string; thread?: string }>();
    threads.filter((t) => !t.members || t.members.includes(me.id)).forEach((t) => out.set(t.group ? t.id : t.withId === me.id ? (t.members ?? []).find((m) => m !== me.id) ?? t.id : t.withId, { id: t.group ? t.id : t.withId, name: t.withName, emoji: t.emoji, sub: t.group ? "Group" : "Recent chat", thread: t.id }));
    accounts.filter((a) => a.id !== me.id).forEach((a) => !out.has(a.id) && out.set(a.id, { id: a.id, name: a.name, emoji: a.emoji, sub: a.handle }));
    CREATORS.forEach((c) => !out.has(c.id) && out.set(c.id, { id: c.id, name: c.name, emoji: c.emoji, sub: c.handle }));
    return [...out.values()].filter((x) => !q || x.name.toLowerCase().includes(q.toLowerCase()));
  }, [threads, accounts, me.id, q]);
  const url = absUrl(item.path);
  const done = () => { setPicked([]); setNote(""); onClose(); };
  const sendAll = () => {
    let sent = 0; let err: string | null = null;
    for (const id of picked) {
      const who = people.find((x) => x.id === id); if (!who) continue;
      const t = who.thread ?? openThread({ id: who.id, name: who.name, emoji: who.emoji });
      const e = send(t, note, { share: { kind: item.kind, id: item.id, title: item.title, emoji: item.emoji } }); if (e) err = e; else sent++;
    }
    if (sent && postId) recordShare(postId);
    if (err) toast(err, "err"); if (sent) { toast(`Sent to ${sent} ${sent === 1 ? "person" : "people"}`); done(); }
  };
  const copy = async () => { try { await navigator.clipboard.writeText(url); toast("Link copied"); if (postId) recordShare(postId); } catch { toast("Couldn't copy. Long-press the link to copy it.", "err"); } };
  const native = async () => { try { if (navigator.share) { await navigator.share({ title: item.title, text: `${item.title} on Crunch`, url }); if (postId) recordShare(postId); } else await copy(); } catch { /* cancelled */ } };
  return (
    <Modal open={open} onClose={done} title="Share">
      <div className="mb-3 flex items-center gap-3 rounded-[1.1rem] tile p-3"><span className="grid h-11 w-11 place-items-center rounded-[0.9rem] bg-cream text-2xl">{item.emoji}</span><span className="min-w-0 flex-1"><b className="block truncate text-sm">{item.title}</b><span className="block truncate text-xs text-brown">{url}</span></span></div>
      <div className="mb-3 grid grid-cols-3 gap-2">
        <button type="button" className="tile press flex flex-col items-center gap-1 rounded-[1.1rem] p-3 text-xs font-semibold" onClick={copy}><Icon n="note" /> Copy link</button>
        <button type="button" className="tile press flex flex-col items-center gap-1 rounded-[1.1rem] p-3 text-xs font-semibold" onClick={native}><Icon n="share" /> More apps</button>
        <Link to="/messages" onClick={done} className="tile press flex flex-col items-center gap-1 rounded-[1.1rem] p-3 text-xs font-semibold"><Icon n="msg" /> Messages</Link>
      </div>
      <span className="label">Send to Crunch friends</span>
      <input className="input mb-2" placeholder="Search people…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search people to share with" />
      <div className="no-scrollbar mb-3 flex max-h-56 flex-col gap-1 overflow-y-auto">
        {people.length === 0 && <p className="py-4 text-center text-sm text-brown">No one found.</p>}
        {people.map((x) => { const on = picked.includes(x.id); return (
          <button key={x.id} type="button" aria-pressed={on} onClick={() => setPicked(on ? picked.filter((y) => y !== x.id) : [...picked, x.id])} className={`press flex items-center gap-3 rounded-[1rem] px-2.5 py-2 text-left transition-colors ${on ? "sel-fill" : "hover:bg-charcoal/[0.05]"}`}>
            <Avatar emoji={x.emoji} size={36} /><span className="min-w-0 flex-1"><b className="block truncate text-sm">{x.name}</b><span className="block truncate text-xs text-brown">{x.sub}</span></span>
            <span className={`grid h-6 w-6 place-items-center rounded-full border ${on ? "border-transparent accent-fill" : "border-charcoal/20"}`}>{on && <Icon n="check" size={14} />}</span>
          </button>); })}
      </div>
      {picked.length > 0 && <div className="rise-in flex gap-2"><input className="input" placeholder="Add a message (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} aria-label="Message" /><button type="button" className="btn-primary shrink-0" onClick={sendAll}>Send</button></div>}
    </Modal>
  );
}

export function SaveSheet({ item, open, onClose }: { item: SavedCollection["items"][number] & { title: string }; open: boolean; onClose: () => void }) {
  const cols = useStore((s) => s.collections); const toggleIn = useStore((s) => s.toggleInCollection); const create = useStore((s) => s.createCollection);
  const savedPost = useStore((s) => (item.kind === "post" ? s.savedPosts.includes(item.id) : item.kind === "recipe" ? s.saved.includes(item.id) : false));
  const toggleSavePost = useStore((s) => s.toggleSavePost); const toggleSave = useStore((s) => s.toggleSave);
  const [name, setName] = useState(""); const [pub, setPub] = useState(false);
  return (
    <Modal open={open} onClose={onClose} title="Save to…">
      <div className="space-y-1.5">
        {(item.kind === "post" || item.kind === "recipe") && (
          <button type="button" aria-pressed={savedPost} className={`press flex w-full items-center gap-3 rounded-[1rem] p-3 text-left ${savedPost ? "sel-fill" : "tile"}`} onClick={() => (item.kind === "post" ? toggleSavePost(item.id) : toggleSave(item.id))}>
            <Icon n="bookmark" fill={savedPost} /><span className="flex-1"><b className="block text-sm">{item.kind === "recipe" ? "My Cookbook · Saved recipes" : "All saved"}</b><span className="text-xs text-brown">{item.kind === "recipe" ? "Find it in My Cookbook" : "Private to you"}</span></span>{savedPost && <Icon n="check" size={18} />}
          </button>
        )}
        {cols.map((c) => { const on = c.items.some((i) => i.id === item.id && i.kind === item.kind); return (
          <button key={c.id} type="button" aria-pressed={on} onClick={() => { toggleIn(c.id, { kind: item.kind, id: item.id }); if (!on && item.kind === "post" && !savedPost) toggleSavePost(item.id); }} className={`press flex w-full items-center gap-3 rounded-[1rem] p-3 text-left ${on ? "sel-fill" : "tile"}`}>
            <Icon n="folder" /><span className="flex-1"><b className="block text-sm">{c.name}</b><span className="text-xs text-brown">{c.items.length} saved · {c.isPublic ? "Public on your profile" : "Private"}</span></span>{on && <Icon n="check" size={18} />}
          </button>); })}
      </div>
      <form className="mt-4 rounded-[1.1rem] tile p-3" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; const id = create(name, pub); toggleIn(id, { kind: item.kind, id: item.id }); if (item.kind === "post" && !savedPost) toggleSavePost(item.id); setName(""); toast(`Saved to ${name.trim()}`); }}>
        <span className="label">New collection</span>
        <div className="flex gap-2"><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Weeknight dinners" maxLength={40} aria-label="Collection name" /><button className="btn-dark shrink-0" disabled={!name.trim()}>Create</button></div>
        <label className="mt-2 flex items-center gap-2 text-xs"><input type="checkbox" checked={pub} onChange={(e) => setPub(e.target.checked)} /> Show on my public profile</label>
      </form>
    </Modal>
  );
}

/* ---------- more menu ---------- */
export function MoreMenu({ p, dark, onEdit }: { p: Post; dark?: boolean; onEdit?: () => void }) {
  const me = useMe()!; const nav = useNavigate(); const [open, setOpen] = useState(false); const [rep, setRep] = useState(false); const box = useRef<HTMLDivElement>(null);
  const s = useStore.getState(); const author = useAuthor(p.userId, { name: p.userName, emoji: p.userEmoji });
  const blocked = useStore((st) => (st.blocks[me.id] ?? []).includes(p.userId)); const muted = useStore((st) => (st.mutes[me.id] ?? []).includes(p.userId));
  useEffect(() => { if (!open) return; const h = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false); document.addEventListener("pointerdown", h); return () => document.removeEventListener("pointerdown", h); }, [open]);
  const mine = p.userId === me.id;
  const comm = [...COMMUNITIES, ...s.communities].find((c) => c.id === p.communityId);
  const isMod = !!comm && (comm.moderators.includes(me.id) || comm.ownerId === me.id || me.role === "admin");
  const item = (icon: string, label: string, fn: () => void, danger?: boolean) => <button type="button" role="menuitem" onClick={() => { setOpen(false); fn(); }} className={`menu-item hover:bg-charcoal/[0.06] ${danger ? "text-[#b4452c]" : ""}`}><Icon n={icon} size={17} /> {label}</button>;
  const copy = async () => { try { await navigator.clipboard.writeText(absUrl(linkOf(p))); toast("Link copied"); } catch { toast("Couldn't copy the link.", "err"); } };
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-label="More options" aria-expanded={open} aria-haspopup="menu" className={`press grid h-9 w-9 place-items-center rounded-full ${dark ? "glass-dark" : "hover:bg-charcoal/[0.06]"}`}><span className="text-lg font-bold leading-none tracking-tighter">···</span></button>
      {open && (
        <div role="menu" className="menu pop-in absolute right-0 top-full z-40 mt-1 w-64 [--origin:top_right]">
          {item("note", "Copy link", copy)}
          {mine ? (<>
            {onEdit && item("note", "Edit", onEdit)}
            {item("star", p.pinned ? "Unpin from profile" : "Pin to profile", () => { s.updatePost(p.id, { pinned: !p.pinned }); toast(p.pinned ? "Unpinned" : "Pinned to your profile"); })}
            {item("msg", (p.commentMode ?? "everyone") === "off" ? "Turn comments on" : "Turn comments off", () => { s.updatePost(p.id, { commentMode: (p.commentMode ?? "everyone") === "off" ? "everyone" : "off" }); })}
            {item("lock", p.visibility === "private" ? "Make public" : "Only me", () => { s.updatePost(p.id, { visibility: p.visibility === "private" ? "public" : "private" }); toast(p.visibility === "private" ? "Now public" : "Now only visible to you"); })}
            {item("close", "Delete", async () => { if (await ask("Delete this for good? Likes, comments and the uploaded files are removed.", "Delete", true)) { s.deletePost(p.id); toast("Deleted"); if (location.pathname.includes(p.id)) nav("/"); } }, true)}
          </>) : (<>
            {item("ban", "Not interested", () => { s.hideFromMe("post", p.id); toast("Got it. You'll see fewer posts like this."); })}
            {(p.hashtags ?? [])[0] && item("filter", `Not interested in #${p.hashtags![0]}`, () => { s.hideFromMe("tag", p.hashtags![0]); toast(`Showing less #${p.hashtags![0]}`); })}
            {item("mute", muted ? `Unmute ${author.name}` : `Mute ${author.name}`, () => { if (muted) s.unmute(p.userId); else s.mute(p.userId); toast(muted ? "Unmuted" : `You won't see ${author.name} in your feeds. They won't know.`); })}
            {isMod && item("shield", "Remove from community", () => { s.removeFromCommunity(p.id); toast("Removed from the community"); })}
            {item("alert", "Report", () => setRep(true), true)}
            {item("ban", blocked ? `Unblock ${author.name}` : `Block ${author.name}`, async () => { if (blocked) { s.unblock(p.userId); toast("Unblocked"); return; } if (await ask(`Block ${author.name}? They won't be able to see your content, comment or message you.`, "Block", true)) { s.block(p.userId); toast("Blocked"); } }, true)}
          </>)}
        </div>
      )}
      <ReportDialog open={rep} onClose={() => setRep(false)} kind="post" targetId={p.id} title={`Report ${kindLabel(p).toLowerCase()}`} allowCopyright />
    </div>
  );
}

/* ---------- comments (shared by every format) ---------- */
export function CommentsPanel({ p }: { p: Post }) {
  const me = useMe()!; const v = useViewer(); const add = useStore((s) => s.addComment);
  const [sort, setSort] = useState<"top" | "new">("top"); const [text, setText] = useState(""); const [reply, setReply] = useState<Comment | null>(null); const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const visible = p.comments.filter((c) => (!c.hidden || c.userId === me.id) && !v.blocked.includes(c.userId ?? "") && !v.blockedBy.includes(c.userId ?? ""));
  const tops = visible.filter((c) => !c.parentId || !visible.some((x) => x.id === c.parentId));
  const at = (c: Comment) => (c.at ? Date.parse(c.at) : 0);
  tops.sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || (sort === "top" ? (b.likes ?? 0) + visible.filter((x) => x.parentId === b.id).length - ((a.likes ?? 0) + visible.filter((x) => x.parentId === a.id).length) || at(b) - at(a) : at(b) - at(a)));
  const mode = p.commentMode ?? prefsOf(useStore.getState().accounts.find((a) => a.id === p.userId)).whoCanComment;
  const submit = () => {
    if (busy) return; setBusy(true);
    const err = add(p.id, text, reply?.id); setBusy(false);
    if (err && !err.startsWith("Your comment is waiting")) return toast(err, "err");
    if (err) toast(err);
    setText(""); setReply(null);
  };
  const mentionQ = /(?:^|\s)@([a-z0-9_.]{1,20})$/i.exec(text)?.[1]?.toLowerCase();
  const accounts = useStore((s) => s.accounts);
  const mentionOpts = mentionQ ? [...accounts.filter((a) => a.id !== me.id).map((a) => ({ h: a.handle, n: a.name, e: a.emoji })), ...CREATORS.map((c) => ({ h: c.handle, n: c.name, e: c.emoji }))].filter((x) => x.h.toLowerCase().includes(mentionQ) || x.n.toLowerCase().includes(mentionQ)).slice(0, 4) : [];
  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <b className="text-sm">{visibleComments(p).length} comment{visibleComments(p).length === 1 ? "" : "s"}</b>
        <Segmented size="sm" label="Sort comments" options={[{ value: "top", label: "Top" }, { value: "new", label: "Newest" }]} value={sort} onChange={setSort} />
      </div>
      <div className="space-y-4">
        {tops.length === 0 && <p className="py-6 text-center text-sm text-brown">{mode === "off" ? "Comments are turned off." : "No comments yet. Start the conversation."}</p>}
        {tops.map((c) => <CommentRow key={c.id} p={p} c={c} replies={visible.filter((x) => x.parentId === c.id).sort((a, b) => at(a) - at(b))} onReply={(k) => { setReply(k); setText(k.userId !== me.id ? `@${(accounts.find((a) => a.id === k.userId)?.handle ?? CREATORS.find((x) => x.id === k.userId)?.handle ?? "").slice(1)} ` : ""); input.current?.focus(); }} />)}
      </div>
      {mode === "off" && p.userId !== me.id ? null : (
        <form className="mt-4 pt-2" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          {reply && <div className="mb-1.5 flex items-center justify-between rounded-full bg-charcoal/[0.05] px-3 py-1 text-xs"><span>Replying to <b>{reply.userName}</b></span><button type="button" onClick={() => { setReply(null); setText(""); }} aria-label="Cancel reply"><G g="✕" size={12} /></button></div>}
          {mentionOpts.length > 0 && <div className="menu mb-1.5">{mentionOpts.map((m) => <button key={m.h} type="button" className="menu-item hover:bg-charcoal/[0.06]" onClick={() => setText(text.replace(/@([a-z0-9_.]{1,20})$/i, m.h + " "))}><Avatar emoji={m.e} size={24} /> {m.n} <span className="text-xs text-brown">{m.h}</span></button>)}</div>}
          <div className="flex gap-2"><UserFace userId={me.id} name={me.name} size={38} /><input ref={input} className="input" placeholder={reply ? "Write a reply…" : "Add a comment… use @ to mention"} value={text} onChange={(e) => setText(e.target.value)} maxLength={500} aria-label={reply ? "Write a reply" : "Add a comment"} /><button className="btn-dark shrink-0" disabled={!text.trim() || busy}>Post</button></div>
        </form>
      )}
    </div>
  );
}
function CommentRow({ p, c, replies, onReply, child }: { p: Post; c: Comment; replies: Comment[]; onReply: (c: Comment) => void; child?: boolean }) {
  const me = useMe()!; const liked = useStore((s) => s.likedComments.includes(c.id)); const like = useStore((s) => s.likeComment); const pin = useStore((s) => s.pinComment); const del = useStore((s) => s.deleteComment);
  const [showReplies, setShow] = useState(replies.length <= 2); const [rep, setRep] = useState(false);
  const isCreator = c.userId === p.userId; const canDelete = c.userId === me.id || p.userId === me.id || me.role === "admin";
  return (
    <div className={`row-in ${child ? "" : ""}`}>
      <div className="flex items-start gap-2.5">
        <Link to={c.userId ? `/u/${c.userId}` : "#"} className="shrink-0"><UserFace userId={c.userId} name={c.userName} size={child ? 28 : 34} /></Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-1.5 text-xs">
            <b className="text-sm">{c.userName}</b>{isCreator && <span className="rounded-full accent-fill px-1.5 py-px text-[10px] font-bold">Creator</span>}
            {c.pinned && <span className="inline-flex items-center gap-0.5 text-[10px] font-bold uppercase tracking-wide text-brown"><Icon n="star" size={11} fill /> Pinned</span>}
            {c.at && <span className="text-brown">{timeAgo(Date.parse(c.at))}</span>}{c.hidden && <span className="text-[#b4452c]">Pending review</span>}
          </div>
          <p className="text-sm leading-snug"><RichText text={c.text} /></p>
          <div className="mt-1 flex items-center gap-3 text-xs font-semibold text-brown">
            <button type="button" onClick={() => like(p.id, c.id)} aria-pressed={liked} className={`press inline-flex min-h-7 items-center gap-1 ${liked ? "text-orange-dark" : ""}`} aria-label={`Like comment, ${c.likes ?? 0}`}><Bump on={liked}><Icon n="heart" size={13} fill={liked} /></Bump>{c.likes ? c.likes : ""}</button>
            <button type="button" className="min-h-7" onClick={() => onReply(child ? { ...c, id: c.parentId! } as Comment : c)}>Reply</button>
            {p.userId === me.id && !child && <button type="button" className="min-h-7" onClick={() => pin(p.id, c.id)}>{c.pinned ? "Unpin" : "Pin"}</button>}
            {c.userId !== me.id && <button type="button" className="min-h-7" onClick={() => setRep(true)}>Report</button>}
            {canDelete && <button type="button" className="min-h-7" onClick={async () => { if (await ask("Delete this comment?", "Delete", true)) del(p.id, c.id); }}>Delete</button>}
          </div>
        </div>
      </div>
      {replies.length > 0 && <div className="ml-11 mt-2 space-y-3 border-l-2 border-charcoal/[0.07] pl-3">
        {showReplies ? replies.map((r) => <CommentRow key={r.id} p={p} c={r} replies={[]} onReply={onReply} child />) : <button type="button" className="text-xs font-semibold text-brown" onClick={() => setShow(true)}>View {replies.length} replies</button>}
      </div>}
      <ReportDialog open={rep} onClose={() => setRep(false)} kind="comment" targetId={c.id} title="Report comment" />
    </div>
  );
}

/* ---------- carousel, lightbox, poll ---------- */
export function Carousel({ images, className = "", aspect = "aspect-[4/5]" }: { images: { id: string; caption?: string }[]; className?: string; aspect?: string }) {
  const [i, setI] = useState(0); const row = useRef<HTMLDivElement>(null); const [full, setFull] = useState<number | null>(null);
  const go = (n: number) => { const el = row.current; if (!el) return; const k = Math.max(0, Math.min(images.length - 1, n)); el.scrollTo({ left: k * el.clientWidth, behavior: "smooth" }); };
  return (
    <div className={`group relative ${className}`}>
      <div ref={row} onScroll={(e) => { const el = e.currentTarget; setI(Math.round(el.scrollLeft / Math.max(1, el.clientWidth))); }} className={`no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain ${aspect}`} aria-roledescription="carousel" aria-label={`${images.length} photos`}>
        {images.map((im, k) => (
          <button key={im.id} type="button" onClick={() => setFull(k)} className="relative h-full w-full shrink-0 snap-center snap-always" aria-label={`Photo ${k + 1} of ${images.length}${im.caption ? ": " + im.caption : ""}. Open full screen`}>
            <StoredImg id={im.id} className="h-full w-full bg-cream" />
            {im.caption && <span className="absolute inset-x-3 bottom-3 rounded-full glass-dark px-3 py-1.5 text-left text-xs font-semibold">{im.caption}</span>}
          </button>
        ))}
      </div>
      {images.length > 1 && <>
        <span className="absolute right-3 top-3 rounded-full glass-dark px-2.5 py-1 text-[11px] font-bold">{i + 1}/{images.length}</span>
        <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center gap-1.5" aria-hidden>{images.map((_, k) => <span key={k} className={`h-1.5 rounded-full bg-[#fff] shadow transition-all duration-300 ${k === i ? "w-4 opacity-100" : "w-1.5 opacity-60"}`} />)}</div>
        {i > 0 && <button type="button" onClick={() => go(i - 1)} className="press absolute left-2 top-1/2 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full glass-dark opacity-0 transition-opacity group-hover:opacity-100 md:grid" aria-label="Previous photo"><Icon n="back" size={18} /></button>}
        {i < images.length - 1 && <button type="button" onClick={() => go(i + 1)} className="press absolute right-2 top-1/2 hidden h-9 w-9 -translate-y-1/2 rotate-180 place-items-center rounded-full glass-dark opacity-0 transition-opacity group-hover:opacity-100 md:grid" aria-label="Next photo"><Icon n="back" size={18} /></button>}
      </>}
      {full !== null && <Lightbox images={images} start={full} onClose={() => setFull(null)} />}
    </div>
  );
}
export function Lightbox({ images, start, onClose }: { images: { id: string; caption?: string }[]; start: number; onClose: () => void }) {
  const [i, setI] = useState(start);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); if (e.key === "ArrowRight") setI((n) => Math.min(images.length - 1, n + 1)); if (e.key === "ArrowLeft") setI((n) => Math.max(0, n - 1)); };
    window.addEventListener("keydown", k); const h = document.documentElement; const was = h.style.overflow; h.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); h.style.overflow = was; };
  }, [images.length, onClose]);
  const sx = useRef(0);
  return createPortal(
    <div className="backdrop-in fixed inset-0 z-[80] flex flex-col bg-[#0c0906]/95 text-[#fff]" role="dialog" aria-modal="true" aria-label="Photo viewer" onPointerDown={(e) => { sx.current = e.clientX; }} onPointerUp={(e) => { const d = e.clientX - sx.current; if (d < -50) setI((n) => Math.min(images.length - 1, n + 1)); if (d > 50) setI((n) => Math.max(0, n - 1)); }}>
      <div className="safe-top flex items-center justify-between p-3"><span className="text-sm font-semibold">{i + 1} / {images.length}</span><button type="button" onClick={onClose} className="press grid h-10 w-10 place-items-center rounded-full bg-[#fff]/15" aria-label="Close"><G g="✕" size={16} /></button></div>
      <div className="relative min-h-0 flex-1"><StoredImg key={images[i].id} id={images[i].id} fit="contain" className="pop-in h-full w-full" /></div>
      {images[i].caption && <p className="p-4 text-center text-sm">{images[i].caption}</p>}
      {images.length > 1 && <div className="flex justify-center gap-3 pb-[max(1rem,env(safe-area-inset-bottom))]"><button type="button" className="press grid h-11 w-11 place-items-center rounded-full bg-[#fff]/15 disabled:opacity-30" disabled={i === 0} onClick={() => setI(i - 1)} aria-label="Previous"><Icon n="back" /></button><button type="button" className="press grid h-11 w-11 rotate-180 place-items-center rounded-full bg-[#fff]/15 disabled:opacity-30" disabled={i === images.length - 1} onClick={() => setI(i + 1)} aria-label="Next"><Icon n="back" /></button></div>}
    </div>, document.body);
}
export function PollView({ p }: { p: Post }) {
  const mine = useStore((s) => s.pollVotes[p.id]); const vote = useStore((s) => s.votePoll);
  if (!p.poll) return null;
  const total = p.poll.options.reduce((t, o) => t + o.votes, 0); const ended = !!p.poll.endsAt && Date.parse(p.poll.endsAt) < Date.now(); const show = !!mine || ended;
  return (
    <div className="space-y-2 rounded-[1.25rem] tile p-3.5" role="group" aria-label={`Poll: ${p.poll.q}`}>
      <b className="block text-sm">{p.poll.q}</b>
      {p.poll.options.map((o) => { const pct = total ? Math.round((o.votes / total) * 100) : 0; const on = mine === o.id; return (
        <button key={o.id} type="button" disabled={ended} onClick={() => vote(p.id, o.id)} aria-pressed={on} className={`press relative flex w-full items-center justify-between overflow-hidden rounded-[0.9rem] border px-3.5 py-2.5 text-left text-sm font-semibold ${on ? "border-orange" : "border-charcoal/10"}`}>
          <span className="absolute inset-y-0 left-0 rounded-[0.9rem] bg-orange/25 transition-[width] duration-700 [transition-timing-function:var(--ease-spring)]" style={{ width: show ? `${pct}%` : 0 }} aria-hidden />
          <span className="relative flex items-center gap-2">{on && <Icon n="check" size={15} />}{o.text}</span>{show && <span className="relative text-xs">{pct}%</span>}
        </button>); })}
      <p className="text-xs text-brown">{total} vote{total === 1 ? "" : "s"}{p.poll.endsAt ? ` · ${ended ? "Final results" : "Ends " + new Date(p.poll.endsAt).toLocaleDateString()}` : ""}{mine && !ended ? " · tap another option to change your vote" : ""}</p>
    </div>
  );
}

/* ---------- recipe panel (opens over Shorts and videos without leaving them) ---------- */
export function RecipePanel({ r, open, onClose }: { r?: Recipe; open: boolean; onClose: () => void }) {
  const saved = useStore((s) => (r ? s.saved.includes(r.id) : false)); const toggleSave = useStore((s) => s.toggleSave); const lists = useStore((s) => s.lists); const addToList = useStore((s) => s.addToList); const createList = useStore((s) => s.createList);
  const owned = useStore((s) => (r ? s.purchases.some((p) => p.status !== "refunded" && p.recipeIds.includes(r.id)) : false)); const me = useMe();
  if (!r) return null;
  const locked = r.price > 0 && !owned && r.creatorId !== me?.id;
  const n = r.nutrition; const hasN = n && n.calories > 0;
  return (
    <Modal open={open} onClose={onClose} title={r.title} wide>
      <div className="grid gap-5 md:grid-cols-[14rem_1fr]">
        <div><Cover emoji={r.emoji} hue={r.hue} id={r.id} photo={r.photo} className="aspect-square rounded-[1.4rem]" size="text-7xl" />
          <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">{[["Prep", `${r.prepMin}m`], ["Cook", `${r.cookMin}m`], ["Serves", String(r.servings)]].map(([k, v]) => <div key={k} className="rounded-[0.9rem] tile p-2"><b className="block text-sm">{v}</b><span className="text-brown">{k}</span></div>)}</div>
          {hasN && <div className="mt-2 grid grid-cols-4 gap-1.5 text-center text-[11px]">{[["kcal", n.calories], ["protein", n.protein + "g"], ["carbs", n.carbs + "g"], ["fat", n.fat + "g"]].map(([k, v]) => <div key={k as string} className="rounded-[0.8rem] bg-charcoal/[0.04] p-1.5"><b className="block">{v}</b><span className="text-brown">{k}</span></div>)}</div>}
        </div>
        <div className="min-w-0">
          <p className="text-sm text-brown">{r.description}</p>
          <div className="mt-2 flex flex-wrap gap-1.5 text-xs"><span className="chip">{r.difficulty}</span><span className="chip">{totalMin(r)} min total</span><span className="chip">{r.cuisine}</span>{r.diet.map((d) => <span key={d} className="chip bg-sage-light">{d}</span>)}</div>
          {locked ? <div className="mt-4 rounded-[1.1rem] tile p-4 text-sm"><b>Full recipe is in the Marketplace</b><p className="text-brown">Ingredients and steps unlock after purchase.</p><CrunchLink to={`/marketplace/${r.id}`} onClick={onClose} className="btn-primary mt-3">See it in the Marketplace</CrunchLink></div> : <>
            <h3 className="h-display mt-4 text-lg">Ingredients</h3>
            <ul className="mt-1 space-y-1 text-sm">{r.ingredients.map((i, k) => <li key={k} className="flex justify-between gap-3 border-b border-charcoal/[0.06] py-1.5"><span>{i.name}</span><span className="text-brown">{i.amount}</span></li>)}</ul>
            <h3 className="h-display mt-4 text-lg">Steps</h3>
            <ol className="mt-1 space-y-2 text-sm">{r.steps.map((s, k) => <li key={k} className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-cream text-xs font-bold">{k + 1}</span><span>{s.text}{s.timerMin ? <span className="ml-1 text-xs text-brown">· {s.timerMin} min</span> : null}</span></li>)}</ol>
            {r.equipment.length > 0 && <p className="mt-3 text-xs text-brown"><b>Equipment:</b> {r.equipment.join(", ")}</p>}
          </>}
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" className={saved ? "btn-ghost" : "btn-primary"} onClick={() => { toggleSave(r.id); toast(saved ? "Removed from your cookbook" : "Saved to your cookbook"); }}><Icon n="bookmark" size={16} fill={saved} /> {saved ? "In your cookbook" : "Save to cookbook"}</button>
            {!locked && <button type="button" className="btn-ghost" onClick={() => { const id = lists[0]?.id ?? createList("Groceries"); addToList(id, r.ingredients.map((i) => ({ name: i.name, qty: i.amount }))); toast(`${r.ingredients.length} ingredients added to your list`); }}><Icon n="basket" size={16} /> Add to list</button>}
            {!locked && <CrunchLink to={`/cook/${r.id}`} className="btn-dark"><Icon n="chefhat" size={16} /> Cook mode</CrunchLink>}
            <CrunchLink to={recipeLink(r)} onClick={onClose} className="btn-outline">Full recipe page</CrunchLink>
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* ---------- cards ---------- */
export function AuthorLine({ p, right, dark }: { p: Post; right?: ReactNode; dark?: boolean }) {
  const a = useAuthor(p.userId, { name: p.userName, emoji: p.userEmoji }); const comms = useStore((s) => s.communities);
  const comm = p.communityId ? [...COMMUNITIES, ...comms].find((c) => c.id === p.communityId) : undefined;
  return (
    <div className="flex items-center gap-3">
      <Link to={`/u/${p.userId}`} className="shrink-0 rounded-full"><Avatar emoji={a.emoji} hue={a.hue} size={42} /></Link>
      <div className="min-w-0 flex-1 leading-tight">
        <div className="flex items-center gap-1.5"><Link to={`/u/${p.userId}`} className="hit-block truncate font-semibold hover:underline">{a.name}</Link>{a.verified && <Verified />}</div>
        <div className={`truncate text-xs ${dark ? "text-[#fff]/75" : "text-brown"}`}>{a.handle} · {timeAgo(postTime(p))}{comm && <> · <Link to={`/c/${comm.id}`} className="hit font-semibold hover:underline">{comm.emoji} {comm.name}</Link></>}{p.visibility === "private" && " · Only you"}{p.visibility === "followers" && " · Followers"}</div>
      </div>
      {right}
    </div>
  );
}
const TYPE_BADGE: Partial<Record<NonNullable<Post["postType"]>, [string, string]>> = { review: ["⭐", "Review"], question: ["❓", "Question"], poll: ["📊", "Poll"], tip: ["💡", "Cooking tip"], combo: ["🧪", "Food combination"], progress: ["⏳", "Cooking progress"], recipe: ["📝", "Recipe"] };

export function ActionRow({ p, onComments, extra }: { p: Post; onComments: () => void; extra?: ReactNode }) {
  const saved = useStore((s) => s.savedPosts.includes(p.id)); const [share, setShare] = useState(false); const [save, setSave] = useState(false);
  const comments = visibleComments(p).length;
  return (
    <div className="flex items-center gap-1.5">
      <ReactionButton p={p} />
      <DislikeButton id={p.id} />
      <button type="button" className="pick" onClick={onComments} aria-label={`Comments, ${comments}`}><span className="inline-flex items-center gap-1.5"><Icon n="msg" size={16} />{fmtCount(comments)}</span></button>
      <button type="button" className="pick" onClick={() => setShare(true)} aria-label="Share"><span className="inline-flex items-center gap-1.5"><Icon n="share" size={16} />{p.shares ? fmtCount(p.shares) : <span className="hidden sm:inline">Share</span>}</span></button>
      {extra}
      <button type="button" className="pick" onClick={() => setSave(true)} aria-pressed={saved} aria-label={saved ? "Saved. Change collections" : "Save"}><span className="inline-flex items-center gap-1.5"><Bump on={saved} className={saved ? "text-orange-dark" : ""}><Icon n="bookmark" size={16} fill={saved} /></Bump>{p.saves ? fmtCount(p.saves) : ""}</span></button>
      <ShareSheet open={share} onClose={() => setShare(false)} item={shareOf(p)} postId={p.id} />
      <SaveSheet open={save} onClose={() => setSave(false)} item={{ kind: "post", id: p.id, title: p.title || p.text }} />
    </div>
  );
}

/** Image / text / recipe / combo / review / question / poll post. */
export const PostCard = memo(function PostCard({ p, full }: { p: Post; full?: boolean }) {
  const nav = useNavigate(); const cat = useCatalogue(); const [comments, setComments] = useState(!!full); const [more, setMore] = useState(!!full); const [panel, setPanel] = useState(false);
  const markSeen = useStore((s) => s.markSeen); const seen = useInView<HTMLElement>(() => markSeen([p.id]));
  const recipe = p.recipeId ? cat.find((r) => r.id === p.recipeId) : undefined; const badge = p.postType ? TYPE_BADGE[p.postType] : undefined;
  const images = p.images?.length ? p.images : p.media?.kind === "image" ? [{ id: p.media.id }] : [];
  const textOnly = !images.length && p.media?.kind !== "video";
  const long = p.text.length > 280 && !more;
  const remix = (p.comboIngredients?.length ? p.comboIngredients : p.ingredients.map(ingIdOf).filter(Boolean)) as string[];
  return (
    <article ref={seen.ref} className="card overflow-hidden">
      <div className="p-4 pb-3"><AuthorLine p={p} right={<div className="flex items-center gap-1"><FollowButton id={p.userId} small /><MoreMenu p={p} /></div>} /></div>
      {badge && <div className="px-4 pb-2"><span className="inline-flex items-center gap-1 rounded-full bg-charcoal/[0.05] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-brown">{badge[0]} {badge[1]}{p.postType === "review" && p.rating ? ` · ${"★".repeat(p.rating)}${"☆".repeat(5 - p.rating)}` : ""}</span></div>}
      {p.title && <h3 className="h-display px-4 pb-1 text-xl">{p.title}</h3>}
      {textOnly && p.postType !== "poll" && !p.poll ? (
        <div className="mx-4 mb-3 rounded-[1.4rem] p-5 text-[1.05rem] font-medium leading-relaxed text-charcoal post-text-fill" style={{ "--h": p.hue } as CSSProperties}>
          <span className="mb-1 block text-3xl" aria-hidden>{p.emoji}</span><RichText text={long ? p.text.slice(0, 260) + "…" : p.text} />{long && <button type="button" className="ml-1 text-sm font-semibold text-brown" onClick={() => setMore(true)}>more</button>}
        </div>
      ) : <>
        {p.text && <p className="px-4 pb-3 text-sm leading-relaxed"><RichText text={long ? p.text.slice(0, 260) + "…" : p.text} />{long && <button type="button" className="ml-1 font-semibold text-brown" onClick={() => setMore(true)}>more</button>}</p>}
        {images.length > 1 ? <Carousel images={images} /> : images.length === 1 ? <Carousel images={images} aspect={p.postType === "progress" ? "aspect-[4/5]" : "aspect-[4/3]"} /> : null}
        {p.media?.kind === "video" && <Link to={linkOf(p)} className="group relative block aspect-video overflow-hidden"><Thumb p={p} className="h-full w-full" /><span className="absolute inset-0 grid place-items-center"><span className="grid h-14 w-14 place-items-center rounded-full glass-dark transition-transform duration-300 group-hover:scale-110"><Icon n="play" size={24} fill /></span></span></Link>}
      </>}
      <div className="space-y-3 p-4 pt-3">
        {p.poll && <PollView p={p} />}
        {p.ingredients.length > 0 && <div className="flex flex-wrap gap-1.5">{p.ingredients.map((i) => <Link key={i} to={`/search?q=${encodeURIComponent(i)}`} className="chip">{i}</Link>)}</div>}
        {(p.postType === "combo" || p.comboIngredients?.length) && remix.length > 0 && <CrunchLink to={`/combiner?ing=${remix.join(",")}`} className="flex items-center gap-3 rounded-[1.1rem] tile p-3 text-sm"><span className="grid h-10 w-10 place-items-center rounded-[0.8rem] accent-fill"><Icon n="combine" /></span><span className="flex-1"><b>Remix this combination</b><span className="block text-xs text-brown">Open these ingredients in the Food Combiner</span></span><Icon n="back" size={16} className="rotate-180" /></CrunchLink>}
        {recipe && <button type="button" onClick={() => setPanel(true)} className="press flex w-full items-center gap-3 rounded-[1.1rem] tile p-3 text-left text-sm"><Cover emoji={recipe.emoji} hue={recipe.hue} id={recipe.id} photo={recipe.photo} className="h-11 w-11 shrink-0 rounded-[0.8rem]" size="text-2xl" /><span className="min-w-0 flex-1"><b className="block truncate">{recipe.title}</b><span className="text-xs text-brown">{totalMin(recipe)} min · {recipe.difficulty} · View recipe</span></span><Icon n="back" size={16} className="rotate-180" /></button>}
        <ActionRow p={p} onComments={() => (full ? document.getElementById("comments")?.scrollIntoView({ behavior: "smooth" }) : setComments(!comments))} extra={!full ? <button type="button" className="pick hidden sm:inline-flex" onClick={() => nav(linkOf(p))}>Open</button> : undefined} />
        {comments && !full && <div className="rise-in border-t border-charcoal/[0.07] pt-3"><CommentsPanel p={p} /></div>}
      </div>
      <RecipePanel r={recipe} open={panel} onClose={() => setPanel(false)} />
    </article>
  );
});

export function VideoCard({ p, wide, row }: { p: Post; wide?: boolean; row?: boolean }) {
  const a = useAuthor(p.userId, { name: p.userName, emoji: p.userEmoji }); const w = useStore((s) => s.watch[p.id]);
  const pct = w && w.dur ? Math.min(100, (w.pos / w.dur) * 100) : 0;
  return (
    <Link to={linkOf(p)} className={`group block ${row ? "flex gap-3" : ""}`}>
      <div className={`relative overflow-hidden rounded-[1.25rem] bg-cream shadow-[var(--lift)] ${row ? "aspect-video w-40 shrink-0 sm:w-48" : "aspect-video"}`}>
        <Thumb p={p} className="h-full w-full transition-transform duration-700 [transition-timing-function:var(--ease-spring)] group-hover:scale-[1.04]" />
        {p.duration ? <span className="absolute bottom-2 right-2 rounded-md bg-[#000]/75 px-1.5 py-0.5 text-[11px] font-bold text-[#fff]">{fmtDuration(p.duration)}</span> : null}
        {pct > 1 && <span className="absolute inset-x-0 bottom-0 h-1 bg-[#fff]/40"><span className="block h-full bg-orange" style={{ width: `${pct}%` }} /></span>}
      </div>
      <div className={`flex gap-2.5 ${row ? "min-w-0 flex-1" : "mt-2.5"}`}>
        {!row && <Avatar emoji={a.emoji} hue={a.hue} size={36} />}
        <div className="min-w-0 flex-1">
          <b className={`line-clamp-2 leading-snug ${wide ? "text-base" : "text-sm"}`}>{p.title || p.text}</b>
          <div className="mt-0.5 flex items-center gap-1 text-xs text-brown"><span className="truncate">{a.name}</span>{a.verified && <Verified size={12} />}</div>
          <div className="text-xs text-brown">{fmtCount(p.views ?? 0)} view{(p.views ?? 0) === 1 ? "" : "s"} · {timeAgo(postTime(p))}{p.category ? ` · ${p.category}` : ""}</div>
          {wide && p.text && <p className="mt-1 line-clamp-2 text-xs text-brown">{p.text}</p>}
        </div>
      </div>
    </Link>
  );
}

export function ShortTile({ p, cat: catLabel }: { p: Post; cat?: string }) {
  return (
    <Link to={linkOf(p)} className="group relative block aspect-[9/16] overflow-hidden rounded-[1.25rem] bg-[#120c08] shadow-[var(--lift)]" aria-label={`Short by ${p.userName}: ${p.text.slice(0, 60)}`}>
      <Thumb p={p} className="h-full w-full transition-transform duration-700 [transition-timing-function:var(--ease-spring)] group-hover:scale-[1.05]" size="text-5xl" />
      <span className="bite-shade pointer-events-none absolute inset-0" aria-hidden />
      {catLabel && <span className="absolute left-2 top-2 rounded-full glass-dark px-2 py-0.5 text-[10px] font-bold">{catLabel}</span>}
      <span className="absolute inset-x-2 bottom-2 text-[#fff]"><span className="line-clamp-2 text-xs font-semibold drop-shadow">{p.text}</span><span className="mt-1 flex items-center gap-1 text-[11px] font-bold opacity-90"><Icon n="play" size={11} fill /> {fmtCount(p.views ?? 0)}</span></span>
    </Link>
  );
}

/** One item of a mixed feed. */
export function FeedItem({ p }: { p: Post }) {
  const k = kindOf(p);
  if (k === "video") return <article className="card p-3 sm:p-4"><div className="mb-3 px-1"><AuthorLine p={p} right={<div className="flex items-center gap-1"><FollowButton id={p.userId} small /><MoreMenu p={p} /></div>} /></div><VideoCard p={p} wide /></article>;
  if (k === "short" && p.media) return <ShortFeedCard p={p} />;
  return <PostCard p={p} />;
}
function ShortFeedCard({ p }: { p: Post }) {
  const nav = useNavigate(); const markSeen = useStore((s) => s.markSeen); const { ref, inView } = useInView<HTMLElement>(() => markSeen([p.id]), 0.7);
  const url = useMediaUrl(inView && p.media?.kind === "video" ? p.media.id : undefined);
  return (
    <article ref={ref} className="card overflow-hidden">
      <div className="p-4 pb-3"><AuthorLine p={p} right={<div className="flex items-center gap-1"><FollowButton id={p.userId} small /><MoreMenu p={p} /></div>} /></div>
      <Link to={linkOf(p)} className="group relative mx-auto block aspect-[9/14] max-h-[34rem] overflow-hidden bg-[#120c08]" aria-label="Watch Short">
        {url ? <video src={url} className="h-full w-full object-cover" muted loop playsInline autoPlay preload="metadata" /> : <Thumb p={p} className="h-full w-full" />}
        <span className="bite-shade pointer-events-none absolute inset-0" aria-hidden />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full glass-dark px-2.5 py-1 text-[11px] font-bold"><Icon n="play" size={11} fill /> Short</span>
        <p className="absolute inset-x-4 bottom-4 line-clamp-3 text-sm font-semibold text-[#fff] drop-shadow">{p.text}</p>
      </Link>
      <div className="p-4"><ActionRow p={p} onComments={() => nav(linkOf(p) + "&c=1")} /></div>
    </article>
  );
}

/** A labelled toggle row (the shared Switch is just the control). */
export function SwitchRow({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: (v: boolean) => void }) {
  return <div className="flex items-center justify-between gap-4 py-3"><span className="text-sm"><span className="font-medium">{label}</span>{hint && <span className="block text-xs text-brown">{hint}</span>}</span><Switch label={label} on={on} onChange={onChange} /></div>;
}

/** Private thumbs-down: never shown to the creator, it just tunes what you're recommended. */
export function DislikeButton({ id, vertical }: { id: string; vertical?: boolean }) {
  const on = useStore((s) => s.dislikes.includes(id)); const toggle = useStore((s) => s.toggleDislike);
  if (vertical) return <button type="button" onClick={() => toggle(id)} aria-pressed={on} aria-label={on ? "Remove dislike" : "Dislike"} className="press flex flex-col items-center gap-1 text-[11px] font-semibold"><span className={`bite-btn grid h-12 w-12 place-items-center rounded-full ${on ? "on" : ""}`}><Icon n="thumb" size={24} fill={on} className="rotate-180" /></span>Dislike</button>;
  return <button type="button" onClick={() => toggle(id)} aria-pressed={on} aria-label={on ? "Remove dislike" : "Dislike"} className="pick"><Bump on={on}><Icon n="thumb" size={17} fill={on} className="rotate-180" /></Bump></button>;
}

/** Full-width video row: edge-to-edge thumbnail, then avatar · title · channel · views · age, and a ··· menu. */
export function VideoRow({ p, compact }: { p: Post; compact?: boolean }) {
  const a = useAuthor(p.userId, { name: p.userName, emoji: p.userEmoji }); const w = useStore((s) => s.watch[p.id]);
  const pct = w && w.dur ? Math.min(100, (w.pos / w.dur) * 100) : 0;
  const markSeen = useStore((s) => s.markSeen); const seen = useInView<HTMLDivElement>(() => markSeen([p.id]));
  return (
    <div ref={seen.ref} className={compact ? "" : "-mx-3"}>
      <Link to={linkOf(p)} className="group relative block aspect-video overflow-hidden bg-[#1f1f1f]" aria-label={p.title || p.text}>
        <Thumb p={p} className="h-full w-full transition-transform duration-500 group-active:scale-[0.99]" />
        {p.duration ? <span className="absolute bottom-2 right-2 rounded bg-[#000]/80 px-1 py-px text-[12px] font-semibold text-[#fff]">{fmtDuration(p.duration)}</span> : null}
        {pct > 1 && <span className="absolute inset-x-0 bottom-0 h-[3px] bg-[#ffffff4d]"><span className="block h-full bg-orange" style={{ width: `${pct}%` }} /></span>}
      </Link>
      <div className="flex gap-3 px-3 pb-5 pt-3">
        <Link to={`/u/${p.userId}`} className="shrink-0"><Avatar emoji={a.emoji} hue={a.hue} size={36} /></Link>
        <Link to={linkOf(p)} className="min-w-0 flex-1">
          <b className="line-clamp-2 text-[15px] font-medium leading-snug">{p.title || p.text}</b>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-1 text-xs text-brown"><span className="inline-flex items-center gap-1">{a.name}{a.verified && <Verified size={11} />}</span>· {fmtCount(p.views ?? 0)} view{(p.views ?? 0) === 1 ? "" : "s"} · {ago(postTime(p))}</span>
        </Link>
        <MoreMenu p={p} />
      </div>
    </div>
  );
}

/** Text tabs with a sliding underline (channel pages, notifications). */
export function YtTabs<T extends string>({ tabs, value, onChange }: { tabs: readonly { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void }) {
  const row = useRef<HTMLDivElement>(null); const [bar, setBar] = useState<{ x: number; w: number } | null>(null);
  useEffect(() => { const el = row.current?.querySelector<HTMLElement>('[aria-selected="true"]'); if (el) { setBar({ x: el.offsetLeft, w: el.offsetWidth }); el.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" }); } }, [value]);
  return (
    <div ref={row} role="tablist" className="no-scrollbar relative -mx-3 flex overflow-x-auto border-b border-[#ffffff1f] px-3">
      {tabs.map((t) => <button key={t.value} type="button" role="tab" aria-selected={t.value === value} onClick={() => onChange(t.value)} className={`shrink-0 px-3.5 py-3 text-[14px] font-semibold transition-colors ${t.value === value ? "text-[#f1f1f1]" : "text-[#aaa]"}`}>{t.label}</button>)}
      {bar && <span aria-hidden className="absolute bottom-0 h-[2px] rounded-full bg-[#f1f1f1] transition-all duration-300 [transition-timing-function:var(--ease-spring)]" style={{ left: bar.x, width: bar.w }} />}
    </div>
  );
}

/** Renders long lists a page at a time: `n` grows as the sentinel nears the screen. Resets when `resetKey` changes. */
export function useIncremental(total: number, step = 8, resetKey: unknown = null) {
  const [n, setN] = useState(step); const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { setN(step); }, [resetKey, step]);
  useEffect(() => {
    const el = ref.current; if (!el || n >= total || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setN((x) => Math.min(total, x + step)); }, { rootMargin: "1000px" });
    io.observe(el); return () => io.disconnect();
  }, [n, total, step]);
  return { n, more: n < total, sentinel: n < total ? <div ref={ref} className="h-24" aria-hidden /> : null };
}

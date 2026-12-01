import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CREATORS } from "../data";
import { Segmented } from "../glass";
import { G, Icon } from "../icons";
import { ReportDialog } from "../safetyUi";
import { useMe, useStore } from "../store";
import type { Msg, Thread } from "../types";
import { Avatar, Empty, Modal, PageHeader, ask, toast } from "../ui";
import { imageToBlob, mediaId, store } from "../social/media";
import { Lightbox, StoredImg } from "../social/kit";
import { timeAgo } from "../social/core";

const SHARE_LINK: Record<NonNullable<Msg["share"]>["kind"], (id: string) => string> = { post: (id) => `/social/p/${id}`, short: (id) => `/bites?p=${id}`, video: (id) => `/social/watch/${id}`, recipe: (id) => `/recipe/${id}`, story: () => "/social", combo: () => "/combiner" };

export default function Messages() {
  const me = useMe()!; const [p, setP] = useSearchParams();
  const threadsAll = useStore((s) => s.threads); const accounts = useStore((s) => s.accounts); const blocks = useStore((s) => s.blocks);
  const send = useStore((s) => s.send); const readThread = useStore((s) => s.readThread); const openThread = useStore((s) => s.openThread); const createGroup = useStore((s) => s.createGroup);
  const accept = useStore((s) => s.acceptThread); const leave = useStore((s) => s.leaveThread); const block = useStore((s) => s.block);
  const [sel, setSel] = useState<string | null>(p.get("t")); const [text, setText] = useState(""); const [newOpen, setNewOpen] = useState(false); const [box, setBox] = useState<"chats" | "requests">(p.get("requests") ? "requests" : "chats");
  const [menu, setMenu] = useState(false); const [rep, setRep] = useState<string | null>(null); const [full, setFull] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null); const fileRef = useRef<HTMLInputElement>(null);
  const mineThreads = useMemo(() => threadsAll.filter((t) => !t.members || t.members.includes(me.id)), [threadsAll, me.id]);
  const isReq = (t: Thread) => (t.requestFor ?? []).includes(me.id);
  const threads = mineThreads.filter((t) => (box === "requests" ? isReq(t) : !isReq(t))).sort((a, b) => Date.parse(b.messages.at(-1)?.at ?? "0") - Date.parse(a.messages.at(-1)?.at ?? "0"));
  const reqCount = mineThreads.filter(isReq).length;
  const t = mineThreads.find((x) => x.id === sel);
  const other = (x: Thread) => { const id = x.group ? null : (x.members ?? [x.withId]).find((m) => m !== me.id) ?? x.withId; const a = id ? accounts.find((y) => y.id === id) : undefined; const c = id ? CREATORS.find((y) => y.id === id) : undefined; return { id, name: x.group ?? a?.name ?? c?.name ?? x.withName, emoji: x.group ? "👥" : a?.emoji ?? c?.emoji ?? x.emoji }; };
  const unread = (x: Thread) => x.unreadBy?.[me.id] ?? (x.members ? 0 : x.unread);
  const whoSent = (m: Msg) => { const id = m.fromId; if (!id) return m.from === "me" ? me.name : t?.withName ?? ""; return accounts.find((a) => a.id === id)?.name ?? CREATORS.find((c) => c.id === id)?.name ?? "Cook"; };
  const mineMsg = (m: Msg) => (m.fromId ? m.fromId === me.id : m.from === "me");
  useEffect(() => { if (sel) readThread(sel); if (p.get("t")) setP({}, { replace: true }); }, [sel]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const b = end.current?.parentElement; if (b) b.scrollTop = b.scrollHeight; }, [t?.messages.length, sel]);
  const o = t ? other(t) : null; const iBlocked = !!o?.id && (blocks[me.id] ?? []).includes(o.id); const theyBlocked = !!o?.id && (blocks[o.id] ?? []).includes(me.id);
  const submit = (extra?: Pick<Msg, "image" | "share">) => { if (!t) return; const err = send(t.id, extra ? "" : text, extra); if (err) return toast(err, "err"); if (!extra) setText(""); if (isReq(t)) accept(t.id); };
  const sendImage = async (f?: File) => {
    if (!f || !t) return; setBusy(true);
    try { const b = await imageToBlob(f, 1400); const id = mediaId(); await store(id, b); submit({ image: id }); } catch (e) { toast((e as Error).message, "err"); }
    setBusy(false);
  };

  return (
    <div>
      <PageHeader title="Messages" sub="Chat with other cooks, share Shorts, videos, posts and recipes." action={<div className="flex gap-2"><Link to="/social/settings" className="btn-ghost !w-11 !p-0" aria-label="Message privacy settings"><Icon n="settings" size={17} /></Link><button className="btn-primary" onClick={() => setNewOpen(true)}>New message</button></div>} />
      <p className="mb-4 rounded-xl bg-sage-light/60 p-3 text-xs">Messages are delivered between accounts on this device; sample creators don't reply. Real delivery across devices needs the backend in docs/BACKEND.md. Be kind and never share personal or payment details.</p>
      {!me.privacy.allowDMs && <p className="mb-4 rounded-xl bg-orange-light/50 p-3 text-sm">You've turned off direct messages in Settings → Privacy.</p>}
      <div className="card grid h-[70vh] overflow-hidden md:grid-cols-[300px_1fr]">
        <div className={`flex min-h-0 flex-col border-cream md:border-r ${sel ? "hidden md:flex" : ""}`}>
          <div className="border-b border-cream p-2"><Segmented size="sm" label="Inbox" options={[{ value: "chats", label: "Chats" }, { value: "requests", label: `Requests${reqCount ? ` (${reqCount})` : ""}` }]} value={box} onChange={setBox} /></div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {threads.length === 0 ? <div className="rise-in flex flex-col items-center gap-2 px-6 py-10 text-center"><div className="tile grid h-16 w-16 place-items-center rounded-[1.4rem] text-3xl">💬</div><b className="mt-1">{box === "requests" ? "No message requests" : "No conversations yet"}</b><p className="max-w-[16rem] text-xs text-brown">{box === "requests" ? "Messages from people you don't follow wait here until you accept them." : "Start one with “New message”, or share something from Social."}</p></div>
              : threads.map((x) => { const ox = other(x); const u = unread(x); const last = x.messages.at(-1); return (
                <button key={x.id} onClick={() => setSel(x.id)} className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-cream ${sel === x.id ? "bg-cream" : ""}`}>
                  <Avatar emoji={ox.emoji} size={42} />
                  <span className="min-w-0 flex-1"><span className="flex items-baseline justify-between gap-2"><b className="truncate text-sm">{ox.name}</b>{last && <span className="shrink-0 text-[11px] text-brown">{timeAgo(Date.parse(last.at))}</span>}</span><span className={`block truncate text-xs ${u ? "font-semibold text-charcoal" : "text-brown"}`}>{last ? (last.share ? `Shared: ${last.share.title}` : last.image ? "📷 Photo" : last.text) : "No messages yet"}</span></span>
                  {u > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-orange px-1 text-[10px] font-bold on-accent">{u}</span>}
                </button>); })}
          </div>
        </div>
        <div className={`flex min-h-0 flex-col ${sel ? "" : "hidden md:flex"}`}>
          {!t || !o ? <div className="hidden flex-1 place-items-center md:grid"><Empty emoji="💬" title="Select a conversation" /></div> : (
            <>
              <div className="flex items-center gap-3 border-b border-cream px-4 py-3">
                <button className="md:hidden" onClick={() => setSel(null)} aria-label="Back"><Icon n="back" size={20} /></button>
                {o.id ? <Link to={`/creator/${o.id}`} className="flex min-w-0 flex-1 items-center gap-3"><Avatar emoji={o.emoji} size={34} /><b className="truncate">{o.name}</b></Link> : <span className="flex min-w-0 flex-1 items-center gap-3"><Avatar emoji="👥" size={34} /><span className="min-w-0"><b className="block truncate">{o.name}</b><span className="block truncate text-xs text-brown">{(t.members ?? []).map((m) => (m === me.id ? "You" : accounts.find((a) => a.id === m)?.name ?? CREATORS.find((c) => c.id === m)?.name ?? "Cook")).join(", ")}</span></span></span>}
                <div className="relative"><button type="button" className="btn-ghost !h-9 !w-9 !p-0" onClick={() => setMenu(!menu)} aria-label="Conversation options" aria-expanded={menu}>···</button>
                  {menu && <div role="menu" className="menu pop-in absolute right-0 top-full z-30 mt-1 w-56 [--origin:top_right]">
                    {o.id && <button type="button" role="menuitem" className="menu-item hover:bg-charcoal/[0.06]" onClick={() => { setMenu(false); setRep("creator:" + o.id); }}><Icon n="alert" size={16} /> Report {o.name.split(" ")[0]}</button>}
                    {o.id && !iBlocked && <button type="button" role="menuitem" className="menu-item text-[#b4452c] hover:bg-charcoal/[0.06]" onClick={async () => { setMenu(false); if (await ask(`Block ${o.name}? They can't message you or see your content.`, "Block", true)) { block(o.id!); toast("Blocked"); } }}><Icon n="ban" size={16} /> Block</button>}
                    <button type="button" role="menuitem" className="menu-item hover:bg-charcoal/[0.06]" onClick={async () => { setMenu(false); if (await ask(t.group ? "Leave this group?" : "Delete this conversation for you?", t.group ? "Leave" : "Delete", true)) { leave(t.id); setSel(null); } }}><Icon n="close" size={16} /> {t.group ? "Leave group" : "Delete conversation"}</button>
                  </div>}</div>
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto p-4">
                {t.messages.length === 0 && <p className="text-center text-sm text-brown">Say hello 👋</p>}
                {t.messages.map((m, i) => { const mine = mineMsg(m); const showName = !!t.group && !mine && t.messages[i - 1]?.fromId !== m.fromId; return (
                  <div key={m.id} className={`group flex flex-col ${mine ? "items-end" : "items-start"}`}>
                    {showName && <span className="mb-0.5 px-2 text-[11px] font-semibold text-brown">{whoSent(m)}</span>}
                    {m.share && <Link to={SHARE_LINK[m.share.kind](m.share.id)} className="rise-in mb-1 flex max-w-[80%] items-center gap-3 rounded-[1.1rem] tile p-2.5 text-left"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-[0.8rem] bg-cream text-2xl">{m.share.emoji}</span><span className="min-w-0"><b className="line-clamp-2 text-sm">{m.share.title}</b><span className="text-[11px] uppercase tracking-wide text-brown">{m.share.kind} · open</span></span></Link>}
                    {m.image && <button type="button" onClick={() => setFull(m.image!)} className="rise-in mb-1 w-56 overflow-hidden rounded-[1.1rem]" aria-label="Open photo"><StoredImg id={m.image} className="aspect-square w-full" /></button>}
                    {m.text && <div className={`rise-in max-w-[80%] whitespace-pre-line break-words rounded-[1.25rem] px-4 py-2 text-sm ${mine ? "rounded-br-md ink-fill text-ivory" : "tile rounded-bl-md"}`}>{m.text}</div>}
                    <span className="mt-0.5 flex gap-2 px-2 text-[10px] text-brown opacity-0 transition-opacity group-hover:opacity-100">{timeAgo(Date.parse(m.at))}{!mine && m.fromId && <button type="button" className="underline" onClick={() => setRep(m.id)}>Report</button>}</span>
                  </div>); })}
                <div ref={end} />
              </div>
              {isReq(t) ? (
                <div className="border-t border-cream p-4 text-center text-sm"><p><b>{o.name}</b> wants to message you. They won't know you've seen this until you reply or accept.</p><div className="mt-3 flex justify-center gap-2"><button className="btn-primary" onClick={() => accept(t.id)}>Accept</button><button className="btn-ghost" onClick={() => { leave(t.id); setSel(null); }}>Delete</button>{o.id && <button className="btn-outline" onClick={() => { block(o.id!); leave(t.id); setSel(null); toast("Blocked"); }}>Block</button>}</div></div>
              ) : iBlocked || theyBlocked ? <p className="border-t border-cream p-4 text-center text-sm text-brown">{iBlocked ? "You blocked this account. Unblock from their profile to message." : "You can't reply to this conversation."}</p> : (
                <form className="flex items-center gap-2 border-t border-cream p-3" onSubmit={(e) => { e.preventDefault(); if (me.privacy.allowDMs) submit(); }}>
                  <button type="button" className="btn-ghost !h-11 !w-11 shrink-0 !p-0" onClick={() => fileRef.current?.click()} disabled={busy || !me.privacy.allowDMs} aria-label="Send a photo"><Icon n="image" size={18} /></button>
                  <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; sendImage(f); }} />
                  <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message…" maxLength={2000} aria-label="Message" />
                  <button className="btn-primary shrink-0" disabled={!text.trim() || !me.privacy.allowDMs}>Send</button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
      <NewMessage open={newOpen} onClose={() => setNewOpen(false)} onPick={(people, group) => { setNewOpen(false); setBox("chats"); setSel(people.length === 1 && !group ? openThread(people[0]) : createGroup(group, people)); }} />
      {rep && <ReportDialog open onClose={() => setRep(null)} kind={rep.startsWith("creator:") ? "creator" : "message"} targetId={rep.replace("creator:", "")} title={rep.startsWith("creator:") ? "Report account" : "Report message"} />}
      {full && <Lightbox images={[{ id: full }]} start={0} onClose={() => setFull(null)} />}
    </div>
  );
}

function NewMessage({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (people: { id: string; name: string; emoji: string }[], group: string) => void }) {
  const me = useMe()!; const accounts = useStore((s) => s.accounts); const blocks = useStore((s) => s.blocks);
  const [q, setQ] = useState(""); const [picked, setPicked] = useState<{ id: string; name: string; emoji: string }[]>([]); const [group, setGroup] = useState("");
  useEffect(() => { if (!open) { setPicked([]); setGroup(""); setQ(""); } }, [open]);
  const blockedEither = (id: string) => (blocks[me.id] ?? []).includes(id) || (blocks[id] ?? []).includes(me.id);
  const people = [...accounts.filter((a) => a.id !== me.id).map((a) => ({ id: a.id, name: a.name, emoji: a.emoji, sub: a.handle })), ...CREATORS.map((c) => ({ id: c.id, name: c.name, emoji: c.emoji, sub: c.handle }))]
    .filter((x) => !blockedEither(x.id) && (!q || (x.name + x.sub).toLowerCase().includes(q.toLowerCase())));
  return (
    <Modal open={open} onClose={onClose} title="New message">
      <input className="input mb-2" placeholder="Search people…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search people" />
      {picked.length > 0 && <div className="mb-2 flex flex-wrap gap-1.5">{picked.map((x) => <button key={x.id} type="button" className="chip bg-orange-light" onClick={() => setPicked(picked.filter((y) => y.id !== x.id))}>{x.emoji} {x.name} <G g="✕" /></button>)}</div>}
      <div className="max-h-[45vh] space-y-1.5 overflow-y-auto">{people.map((c) => { const on = picked.some((x) => x.id === c.id); return <button key={c.id} aria-pressed={on} className={`flex w-full items-center gap-3 rounded-xl p-3 text-left ${on ? "sel-fill" : "bg-cream hover:bg-cream-dark"}`} onClick={() => setPicked(on ? picked.filter((x) => x.id !== c.id) : [...picked, { id: c.id, name: c.name, emoji: c.emoji }])}><Avatar emoji={c.emoji} size={40} /><span className="flex-1"><b className="block text-sm">{c.name}</b><span className="text-xs text-brown">{c.sub}</span></span>{on && <Icon n="check" size={18} />}</button>; })}</div>
      {picked.length > 1 && <input className="input mt-3" placeholder="Group name (optional)" value={group} onChange={(e) => setGroup(e.target.value)} maxLength={40} aria-label="Group name" />}
      <button className="btn-primary mt-3 w-full" disabled={!picked.length} onClick={() => onPick(picked, picked.length > 1 ? group || picked.map((x) => x.name.split(" ")[0]).join(", ") : "")}>{picked.length > 1 ? `Start group with ${picked.length}` : "Chat"}</button>
    </Modal>
  );
}

import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CREATORS } from "../../data";
import { matchScore } from "../../engine";
import { Segmented } from "../../glass";
import { Icon } from "../../icons";
import { useMe, useStore } from "../../store";
import type { Community } from "../../types";
import { Avatar, Empty, Modal, toast } from "../../ui";
import { chronological } from "../core";
import { FeedItem, FollowButton, useVisiblePosts } from "../kit";
import { COMMUNITIES } from "../seed";

export function useCommunities() { const custom = useStore((s) => s.communities); return useMemo(() => [...COMMUNITIES, ...custom], [custom]); }
/** Real members only: moderators plus accounts that joined. */
export function useMembers(c?: Community) {
  const joined = useStore((s) => (c ? s.communityMembers[c.id] : undefined));
  return useMemo(() => (c ? [...new Set([...c.moderators, ...(joined ?? [])])] : []), [c, joined]);
}

export function CommunitiesView() {
  const me = useMe()!; const all = useCommunities(); const members = useStore((s) => s.communityMembers); const visible = useVisiblePosts();
  const [q, setQ] = useState(""); const [make, setMake] = useState(false);
  const list = all.map((c) => ({ c, s: q ? matchScore(q, c.name + " " + c.description + " " + c.tags.join(" ")) : 1, mine: (members[c.id] ?? []).includes(me.id), posts: visible.filter((p) => p.communityId === c.id) }))
    .filter((x) => x.s > 0).sort((a, b) => Number(b.mine) - Number(a.mine) || b.s - a.s || b.posts.length - a.posts.length);
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><h2 className="h-display text-2xl">Food Communities</h2><p className="text-sm text-brown">Join people who cook what you cook. Each community has its own feed, discussions and moderators.</p></div><button className="btn-primary" onClick={() => setMake(true)}><Icon n="plus" size={16} /> New community</button></div>
      <div className="relative mb-5 max-w-md"><Icon n="search" size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-brown" /><input className="input !rounded-full !pl-10" placeholder="Search communities…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search communities" /></div>
      {!list.length ? <Empty emoji="🔍" title="No communities match" action={<button className="btn-primary" onClick={() => setMake(true)}>Start one</button>} /> : (
        <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{list.map(({ c, mine, posts }) => <CommunityCard key={c.id} c={c} mine={mine} posts={posts.length} />)}</div>
      )}
      <NewCommunity open={make} onClose={() => setMake(false)} />
    </div>
  );
}
function CommunityCard({ c, mine, posts }: { c: Community; mine: boolean; posts: number }) {
  const join = useStore((s) => s.joinCommunity); const leave = useStore((s) => s.leaveCommunity); const n = useMembers(c).length;
  return (
    <div className="card lift flex flex-col overflow-hidden">
      <Link to={`/social/c/${c.id}`} className="community-banner relative grid h-24 place-items-center text-5xl" style={{ "--h": c.hue } as React.CSSProperties}><span className="drop-shadow">{c.emoji}</span></Link>
      <div className="flex flex-1 flex-col p-4">
        <Link to={`/social/c/${c.id}`} className="hit-block h-display text-lg hover:underline">{c.name}</Link>
        <p className="mt-0.5 line-clamp-2 flex-1 text-sm text-brown">{c.description}</p>
        <div className="mt-3 flex items-center justify-between gap-2"><span className="text-xs text-brown">{n} member{n === 1 ? "" : "s"} · {posts} post{posts === 1 ? "" : "s"}</span>
          <button type="button" className={mine ? "btn-ghost !px-3 !py-1.5 !text-xs" : "btn-dark !px-3 !py-1.5 !text-xs"} onClick={() => { if (mine) leave(c.id); else { join(c.id); toast(`Joined ${c.name}`); } }}>{mine ? "Joined" : "Join"}</button></div>
      </div>
    </div>
  );
}

function NewCommunity({ open, onClose }: { open: boolean; onClose: () => void }) {
  const create = useStore((s) => s.createCommunity);
  const [f, setF] = useState({ name: "", emoji: "🍳", description: "", rules: "Be kind and constructive.\nFood and cooking only.\nNo spam or selling outside the Marketplace.", tags: "" });
  const submit = () => {
    const err = create({ name: f.name, emoji: f.emoji, description: f.description, guidelines: f.rules.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 10), tags: f.tags.split(/[,\s#]+/).map((x) => x.toLowerCase()).filter(Boolean).slice(0, 8) });
    if (err) return toast(err, "err"); toast("Community created. You're its moderator."); onClose(); setF({ ...f, name: "", description: "", tags: "" });
  };
  return (
    <Modal open={open} onClose={onClose} title="Start a community">
      <div className="space-y-3">
        <div className="flex gap-2"><div><span className="label">Icon</span><div className="flex flex-wrap gap-1">{["🍳", "🌶️", "🍣", "🥖", "🍰", "🌱", "🍖", "🍜"].map((e) => <button key={e} type="button" onClick={() => setF({ ...f, emoji: e })} aria-pressed={f.emoji === e} className={`press grid h-10 w-10 place-items-center rounded-[0.9rem] text-lg ${f.emoji === e ? "sel-fill" : "tile"}`}>{e}</button>)}</div></div></div>
        <div><label className="label" htmlFor="cm-n">Name</label><input id="cm-n" className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={40} placeholder="e.g. Spice Hunters" /></div>
        <div><label className="label" htmlFor="cm-d">What's it about?</label><textarea id="cm-d" className="input" rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} maxLength={280} /></div>
        <div><label className="label" htmlFor="cm-t">Topics (comma separated)</label><input id="cm-t" className="input" value={f.tags} onChange={(e) => setF({ ...f, tags: e.target.value })} placeholder="spicy, chili, hot sauce" /></div>
        <div><label className="label" htmlFor="cm-r">Guidelines (one per line)</label><textarea id="cm-r" className="input" rows={4} value={f.rules} onChange={(e) => setF({ ...f, rules: e.target.value })} /></div>
        <p className="text-xs text-brown">Crunch's community rules and the Safety Center apply on top of your guidelines. Moderators can remove posts from the community.</p>
        <button type="button" className="btn-primary w-full" onClick={submit}>Create community</button>
      </div>
    </Modal>
  );
}

const CTABS = [{ value: "feed", label: "Feed" }, { value: "discuss", label: "Discussions" }, { value: "media", label: "Photos & videos" }, { value: "polls", label: "Polls" }, { value: "members", label: "Members" }, { value: "about", label: "Guidelines" }] as const;
export default function CommunityPage() {
  const { id } = useParams(); const me = useMe()!; const all = useCommunities(); const c = all.find((x) => x.id === id);
  const members = useMembers(c); const join = useStore((s) => s.joinCommunity); const leave = useStore((s) => s.leaveCommunity); const accounts = useStore((s) => s.accounts);
  const visible = useVisiblePosts(); const [tab, setTab] = useState<(typeof CTABS)[number]["value"]>("feed"); const [q, setQ] = useState("");
  const posts = useMemo(() => chronological(visible.filter((p) => p.communityId === id)), [visible, id]);
  if (!c) return <Empty emoji="🔍" title="Community not found" action={<Link to="/social?tab=communities" className="btn-primary">All communities</Link>} />;
  const isMember = members.includes(me.id); const isMod = c.moderators.includes(me.id) || c.ownerId === me.id;
  const filtered = (tab === "discuss" ? posts.filter((p) => p.postType === "question" || p.postType === "text" || p.postType === "tip" || (!p.media && !p.images?.length && !p.poll)) : tab === "media" ? posts.filter((p) => p.media || p.images?.length) : tab === "polls" ? posts.filter((p) => p.poll) : posts)
    .filter((p) => !q || (p.title + " " + p.text + " " + p.ingredients.join(" ")).toLowerCase().includes(q.toLowerCase()));
  const person = (uid: string) => { const cr = CREATORS.find((x) => x.id === uid); const a = accounts.find((x) => x.id === uid); return { name: cr?.name ?? a?.name ?? "Cook", emoji: cr?.emoji ?? a?.emoji ?? "🍳", hue: cr?.hue ?? 30, handle: cr?.handle ?? a?.handle ?? "" }; };
  return (
    <div>
      <Link to="/social?tab=communities" className="btn-ghost mb-3 !px-3 !py-1.5 !text-sm"><Icon n="back" size={16} /> Communities</Link>
      <div className="card mb-5 overflow-hidden">
        <div className="community-banner relative h-28 md:h-36" style={{ "--h": c.hue } as React.CSSProperties} />
        <div className="relative -mt-10 flex flex-wrap items-end gap-4 px-5 pb-5">
          <span className="grid h-20 w-20 place-items-center rounded-[1.4rem] bg-ivory text-5xl shadow-[var(--lift)] ring-4 ring-ivory">{c.emoji}</span>
          <div className="min-w-0 flex-1"><h1 className="h-display text-3xl">{c.name}</h1><p className="text-sm text-brown">{members.length} member{members.length === 1 ? "" : "s"} · {posts.length} post{posts.length === 1 ? "" : "s"}{isMod && " · You moderate this community"}</p></div>
          <div className="flex gap-2">
            {isMember && <Link to={`/social/create/post?community=${c.id}`} className="btn-primary"><Icon n="plus" size={16} /> Post</Link>}
            {!isMod && <button type="button" className={isMember ? "btn-ghost" : "btn-dark"} onClick={() => { if (isMember) leave(c.id); else { join(c.id); toast(`Welcome to ${c.name}`); } }}>{isMember ? "Leave" : "Join community"}</button>}
          </div>
        </div>
        <p className="px-5 pb-5 text-sm">{c.description}</p>
      </div>
      <Segmented role="tablist" options={CTABS} value={tab} onChange={setTab} className="mb-4" />
      {tab === "members" ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{members.map((m) => { const pp = person(m); return <div key={m} className="card flex items-center gap-3 p-3"><Link to={`/creator/${m}`}><Avatar emoji={pp.emoji} hue={pp.hue} size={44} /></Link><Link to={`/creator/${m}`} className="min-w-0 flex-1"><b className="block truncate text-sm">{pp.name}</b><span className="text-xs text-brown">{c.moderators.includes(m) ? "Moderator" : "Member"}{pp.handle ? ` · ${pp.handle}` : ""}</span></Link><FollowButton id={m} small /></div>; })}</div>
      ) : tab === "about" ? (
        <div className="card max-w-2xl p-5"><h2 className="h-display text-xl">Community guidelines</h2><ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">{c.guidelines.map((g) => <li key={g}>{g}</li>)}</ol><p className="mt-4 text-xs text-brown">Posts that break these can be removed by moderators and reported to Crunch's safety team. <Link to="/safety" className="underline">Safety Center</Link></p><div className="mt-4 flex flex-wrap gap-1.5">{c.tags.map((t) => <Link key={t} to={`/social/search?q=${encodeURIComponent("#" + t)}`} className="chip">#{t}</Link>)}</div></div>
      ) : (
        <div className="mx-auto max-w-2xl">
          <div className="relative mb-4"><Icon n="search" size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-brown" /><input className="input !rounded-full !pl-10" placeholder={`Search ${c.name}…`} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search this community" /></div>
          {!isMember && <div className="mb-4 rounded-[1.2rem] tile p-4 text-sm">Join to post, ask questions and share your creations here.</div>}
          {filtered.length ? <div className="grid gap-5">{filtered.map((p) => <FeedItem key={p.id} p={p} />)}</div> : <Empty emoji={c.emoji} title={q ? "Nothing matches" : "No posts here yet"} text={isMember ? "Start the first conversation." : undefined} action={isMember ? <Link to={`/social/create/post?community=${c.id}${tab === "polls" ? "&type=poll" : tab === "discuss" ? "&type=question" : ""}`} className="btn-primary">Post in {c.name}</Link> : undefined} />}
        </div>
      )}
    </div>
  );
}

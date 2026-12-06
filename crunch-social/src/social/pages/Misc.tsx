import { useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { CREATORS } from "../../data";
import { Segmented, Select } from "../../glass";
import { Icon } from "../../icons";
import { ageOf, useMe, useStore } from "../../store";
import type { Notif } from "../../types";
import { Avatar, Empty, Modal, PageHeader, ask, toast } from "../../ui";
import { kindOf, timeAgo } from "../core";
import { CommentsPanel, FeedItem, PostCard, SwitchRow, useVisiblePosts } from "../kit";
import { isMinor, notifCat, notifKey, prefsOf } from "../slice";
import { useAppearance, type Mode } from "../../theme";
import { CRUNCH_URL } from "../crunch";

/* ---------- notifications ---------- */
const NTABS = [{ value: "all", label: "All" }, { value: "social", label: "Social" }, { value: "creator", label: "Creator updates" }, { value: "comments", label: "Comments" }, { value: "system", label: "System" }, { value: "requests", label: "Requests" }] as const;
const ICON: Record<Notif["type"], string> = { follow: "user", like: "heart", comment: "msg", reply: "msg", mention: "people", share: "share", request: "user", purchase: "bag", post: "play", community: "people", recipe: "chefhat", story: "camera", review: "star", challenge: "medal", update: "megaphone" };
const PREFS: [string, string][] = [["follows", "New followers & requests"], ["likes", "Reactions, saves & shares"], ["comments", "Comments & replies"], ["mentions", "Mentions"], ["creators", "Uploads from people I follow"], ["communities", "Community activity"], ["reviews", "Recipe reviews"], ["purchases", "Orders"], ["challenges", "Challenges"], ["updates", "Crunch updates"]];

export function Notifications() {
  const me = useMe()!; const nav = useNavigate(); const [sp, setSp] = useSearchParams(); const tab = (NTABS.some((t) => t.value === sp.get("tab")?.toLowerCase()) ? sp.get("tab")!.toLowerCase() : "all") as (typeof NTABS)[number]["value"];
  const notifs = useStore((s) => s.notifs); const read = useStore((s) => s.readNotif); const readAll = useStore((s) => s.readAll); const allReq = useStore((s) => s.followRequests); const requests = allReq.filter((r) => r.to === me.id); const accounts = useStore((s) => s.accounts);
  const approve = useStore((s) => s.approveRequest); const decline = useStore((s) => s.declineRequest); const update = useStore((s) => s.updateAccount); const msgRequests = useStore((s) => s.threads.filter((t) => (t.requestFor ?? []).includes(me.id)).length);
  const [prefs, setPrefs] = useState(false);
  const mine = notifs.filter((n) => (!n.to || n.to === me.id) && me.notify[notifKey(n.type)] !== false);
  const list = tab === "all" ? mine : mine.filter((n) => (n.cat ?? notifCat(n.type)) === tab);
  const count = (t: string) => (t === "requests" ? requests.length : mine.filter((n) => !n.read && (t === "all" || (n.cat ?? notifCat(n.type)) === t)).length);
  const when = (n: Notif) => (n.ts ? timeAgo(Date.parse(n.ts)) : n.at);
  return (
    <div>
      <PageHeader title="Notifications" sub="Everything happening around your Shorts, videos, posts and recipes." action={<div className="flex gap-2"><button className="btn-ghost" onClick={() => setPrefs(true)}><Icon n="settings" size={16} /> Preferences</button><button className="btn-dark" onClick={readAll}>Mark all read</button></div>} />
      <Segmented role="tablist" options={NTABS.map((t) => ({ value: t.value, label: <span>{t.label}{count(t.value) ? <span className="ml-1.5 rounded-full bg-orange px-1.5 text-[10px] font-bold on-accent">{count(t.value)}</span> : null}</span> }))} value={tab} onChange={(v) => setSp(v === "all" ? {} : { tab: v }, { replace: true })} className="mb-5" />
      {tab === "requests" ? (
        <div className="space-y-3">
          {msgRequests > 0 && <Link to="/messages?requests=1" className="card flex items-center gap-3 p-4"><span className="grid h-11 w-11 place-items-center rounded-full tile"><Icon n="msg" /></span><span className="flex-1"><b>Message requests</b><span className="block text-xs text-brown">{msgRequests} waiting from people you don't follow</span></span><Icon n="back" size={16} className="rotate-180" /></Link>}
          {requests.length === 0 && !msgRequests ? <Empty emoji="👋" title="No requests" text={prefsOf(me).privateAccount ? "When someone asks to follow your private account, it shows up here." : "Your account is public, so people can follow you without asking."} /> : requests.map((r) => { const a = accounts.find((x) => x.id === r.from); return (
            <div key={r.id} className="row-in card flex items-center gap-3 p-4"><Link to={`/u/${r.from}`}><Avatar emoji={a?.emoji ?? "🍳"} size={44} /></Link><span className="min-w-0 flex-1"><b className="block truncate">{a?.name ?? "Crunch cook"}</b><span className="text-xs text-brown">wants to follow you · {timeAgo(Date.parse(r.at))}</span></span><button className="btn-primary !px-3 !py-1.5 !text-sm" onClick={() => { approve(r.id); toast("Request approved"); }}>Approve</button><button className="btn-ghost !px-3 !py-1.5 !text-sm" onClick={() => decline(r.id)}>Decline</button></div>); })}
        </div>
      ) : list.length === 0 ? <Empty emoji="🔔" title="You're all caught up" text="Reactions, comments, mentions, new followers and uploads from people you follow show up here." /> : (
        <ul className="card divide-y divide-charcoal/[0.06] overflow-hidden">{list.map((n) => (
          <li key={n.id}><button type="button" onClick={() => { read(n.id); if (n.link) nav(n.link); }} className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-charcoal/[0.03] ${n.read ? "" : "bg-orange-light/30"}`}>
            <span className="relative">{n.fromId ? <Avatar emoji={accounts.find((a) => a.id === n.fromId)?.emoji ?? CREATORS.find((c) => c.id === n.fromId)?.emoji ?? "🍳"} size={42} /> : <span className="grid h-[42px] w-[42px] place-items-center rounded-full tile"><Icon n={ICON[n.type]} size={18} /></span>}{n.fromId && <span className="absolute -bottom-0.5 -right-0.5 grid h-5 w-5 place-items-center rounded-full accent-fill ring-2 ring-ivory"><Icon n={ICON[n.type]} size={11} /></span>}</span>
            <span className="min-w-0 flex-1 text-sm">{n.text}<span className="mt-0.5 block text-xs text-brown">{when(n)}</span></span>{!n.read && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-orange" aria-label="Unread" />}
          </button></li>))}</ul>
      )}
      <Modal open={prefs} onClose={() => setPrefs(false)} title="Notification preferences">
        <div className="divide-y divide-cream">{PREFS.map(([k, label]) => <div key={k} className="py-1"><SwitchRow label={label} on={me.notify[k] !== false} onChange={(v) => update({ notify: { ...me.notify, [k]: v } })} /></div>)}</div>
        <p className="mt-3 text-xs text-brown">Turning one off hides those notifications here and in the bell.</p>
      </Modal>
    </div>
  );
}

/* ---------- single post ---------- */
export function PostPage() {
  const { id } = useParams(); const visible = useVisiblePosts(); const p = visible.find((x) => x.id === id); const nav = useNavigate();
  const more = useMemo(() => (p ? visible.filter((x) => x.id !== p.id && (x.userId === p.userId || x.communityId === p.communityId) && kindOf(x) === "post").slice(0, 3) : []), [p, visible]);
  if (!p) return <Empty emoji="🔍" title="Post not available" text="It may have been deleted, made private, or you don't have permission to see it." action={<Link to="/" className="btn-primary">Back to Social</Link>} />;
  if (kindOf(p) === "video") { nav(`/watch/${p.id}`, { replace: true }); return null; }
  return (
    <div className="mx-auto max-w-2xl">
      <button type="button" onClick={() => (history.length > 1 ? nav(-1) : nav("/"))} className="btn-ghost mb-3 !px-3 !py-1.5 !text-sm"><Icon n="back" size={16} /> Back</button>
      {kindOf(p) === "post" ? <PostCard p={p} full /> : <FeedItem p={p} />}
      <section id="comments" className="card mt-4 scroll-mt-24 p-4 md:p-5"><CommentsPanel p={p} /></section>
      {more.length > 0 && <section className="mt-8"><h2 className="h-display mb-3 text-xl">More like this</h2><div className="grid gap-5">{more.map((x) => <PostCard key={x.id} p={x} />)}</div></section>}
    </div>
  );
}

/* ---------- social settings ---------- */
export function SocialSettings() {
  const me = useMe()!; const setSocial = useStore((s) => s.setSocial); const prefs = prefsOf(me); const minor = isMinor(me);
  const blocks = useStore((s) => s.blocks[me.id]) ?? []; const mutes = useStore((s) => s.mutes[me.id]) ?? []; const restricted = useStore((s) => s.restricted[me.id]) ?? []; const ni = useStore((s) => s.notInterested);
  const unblock = useStore((s) => s.unblock); const unmute = useStore((s) => s.unmute); const unrestrict = useStore((s) => s.unrestrict); const undo = useStore((s) => s.undoHide); const reset = useStore((s) => s.resetInterests); const accounts = useStore((s) => s.accounts);
  const by = useStore((s) => s.followingBy); const removeFollower = useStore((s) => s.removeFollower); const update = useStore((s) => s.updateAccount);
  const followers = Object.entries(by).filter(([who, l]) => who !== me.id && l.includes(me.id)).map(([who]) => who);
  const who = (id: string) => { const a = accounts.find((x) => x.id === id); const c = CREATORS.find((x) => x.id === id); return { name: a?.name ?? c?.name ?? "Crunch cook", emoji: a?.emoji ?? c?.emoji ?? "🍳" }; };
  const People = ({ ids, action, label, empty }: { ids: string[]; action: (id: string) => void; label: string; empty: string }) => ids.length ? <ul className="space-y-2">{ids.map((id) => <li key={id} className="flex items-center gap-3"><Avatar emoji={who(id).emoji} size={34} /><Link to={`/u/${id}`} className="flex-1 text-sm font-semibold">{who(id).name}</Link><button type="button" className="btn-ghost !px-3 !py-1.5 !text-xs" onClick={() => action(id)}>{label}</button></li>)}</ul> : <p className="text-sm text-brown">{empty}</p>;
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Settings" sub="Your account, who can find you, follow you, comment and message, plus what your feed shows." action={<Link to={`/u/${me.id}`} className="btn-ghost">Your profile</Link>} />
      <div className="grid gap-4">
        <Account />
        <section className="card p-5"><h2 className="h-display mb-2 text-xl">Privacy</h2>
          <div className="divide-y divide-cream">
            <SwitchRow label="Private account (people must request to follow you)" on={prefs.privateAccount} onChange={(v) => setSocial({ privateAccount: v })} />
            <SwitchRow label="Show my profile in search and suggestions" on={me.privacy.publicProfile} onChange={(v) => update({ privacy: { ...me.privacy, publicProfile: v } })} />
            <SwitchRow label="Allow direct messages" on={me.privacy.allowDMs} onChange={(v) => update({ privacy: { ...me.privacy, allowDMs: v } })} />
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Select label="Who can comment on my posts" value={prefs.whoCanComment} onChange={(v) => setSocial({ whoCanComment: v as typeof prefs.whoCanComment })} options={[{ value: "everyone", label: "Everyone" }, { value: "followers", label: "People I follow" }, { value: "off", label: "No one" }]} />
            <Select label="Who can message me" value={prefs.whoCanMessage} onChange={(v) => setSocial({ whoCanMessage: v as typeof prefs.whoCanMessage })} options={[...(minor ? [] : [{ value: "everyone", label: "Everyone (strangers go to requests)" }]), { value: "followers", label: "People I follow back" }, { value: "nobody", label: "No one" }]} />
          </div>
          {minor && <p className="mt-3 rounded-xl bg-sage-light/60 p-3 text-xs">Because you're {ageOf(me)}, Crunch keeps extra protections on: messages only from people you follow, your stories default to followers, and adults-only content is hidden.</p>}
        </section>
        <section className="card p-5"><h2 className="h-display mb-2 text-xl">Stories &amp; history</h2><div className="divide-y divide-cream">
          <SwitchRow label="Keep my expired stories in a private archive" on={prefs.archiveStories} onChange={(v) => setSocial({ archiveStories: v })} />
          <SwitchRow label="Pause watch history" on={prefs.pauseHistory} onChange={(v) => setSocial({ pauseHistory: v })} />
        </div><Link to="/history" className="mt-2 inline-block text-sm font-semibold underline">Manage watch history</Link></section>
        <section className="card p-5"><h2 className="h-display mb-1 text-xl">Recommendations</h2><p className="mb-3 text-sm text-brown">For You learns from what you watch, react to, save, share, comment on, search for and follow. Nothing leaves this device.</p>
          <div className="space-y-2 text-sm">
            {ni.tags.length > 0 && <div><b>Hidden hashtags</b><div className="mt-1 flex flex-wrap gap-1.5">{ni.tags.map((t) => <button key={t} type="button" className="chip" onClick={() => undo("tag", t)}>#{t} · undo</button>)}</div></div>}
            {ni.users.length > 0 && <div><b>Hidden creators</b><div className="mt-1 flex flex-wrap gap-1.5">{ni.users.map((u) => <button key={u} type="button" className="chip" onClick={() => undo("user", u)}>{who(u).name} · undo</button>)}</div></div>}
            <p className="text-brown">{ni.posts.length} item{ni.posts.length === 1 ? "" : "s"} marked “Not interested”.</p>
          </div>
          <button type="button" className="btn-outline mt-3" onClick={async () => { if (await ask("Reset your recommendations? Your feed starts fresh and “Not interested” choices are cleared.", "Reset", true)) { reset(); toast("Recommendations reset"); } }}>Reset recommendations</button>
        </section>
        <section className="card p-5"><h2 className="h-display mb-3 text-xl">Followers</h2><People ids={followers} action={(id) => { removeFollower(id); toast("Follower removed"); }} label="Remove" empty="No followers from accounts on this device yet." /></section>
        <section className="card p-5"><h2 className="h-display mb-3 text-xl">Blocked</h2><People ids={blocks} action={(id) => { unblock(id); toast("Unblocked"); }} label="Unblock" empty="You haven't blocked anyone." /></section>
        <section className="card p-5"><h2 className="h-display mb-3 text-xl">Muted</h2><People ids={mutes} action={(id) => unmute(id)} label="Unmute" empty="No muted accounts." /></section>
        <section className="card p-5"><h2 className="h-display mb-3 text-xl">Restricted from commenting</h2><People ids={restricted} action={(id) => unrestrict(id)} label="Remove" empty="No one is restricted." /></section>
        <p className="text-xs text-brown">Notification preferences are on the <Link to="/notifications" className="underline">Notifications</Link> page. Report anything harmful from its ··· menu; see the <Link to="/safety" className="underline">Safety Center</Link>.</p>
      </div>
    </div>
  );
}

/** Name, appearance and sign-out (Crunch Social is a separate app from Crunch, with its own account on this device). */
function Account() {
  const me = useMe()!; const update = useStore((s) => s.updateAccount); const logOut = useStore((s) => s.logOut); const nav = useNavigate();
  const mode = useAppearance((s) => s.mode); const setMode = useAppearance((s) => s.setMode); const [name, setName] = useState(me.name);
  return (
    <section className="card p-5"><h2 className="h-display mb-3 text-xl">Account</h2>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <label className="block"><span className="label">Display name</span><input className="input" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} /></label>
        <button type="button" className="btn-dark" disabled={name.trim().length < 2 || name.trim() === me.name} onClick={() => { update({ name: name.trim() }); toast("Name updated"); }}>Save name</button>
      </div>
      <p className="mt-2 text-xs text-brown">{me.handle} · {me.email}</p>
      <div className="mt-4"><span className="label">Appearance</span><Segmented label="Appearance" options={[{ value: "auto", label: "Match device" }, { value: "light", label: "Light" }, { value: "dark", label: "Dark" }]} value={mode} onChange={(m) => setMode(m as Mode)} /></div>
      <div className="mt-4 flex flex-wrap gap-2"><a href={CRUNCH_URL} target="_blank" rel="noopener" className="btn-ghost">Open the Crunch app ↗</a><button type="button" className="btn-outline" onClick={() => { logOut(); nav("/auth"); }}>Log out</button></div>
    </section>
  );
}

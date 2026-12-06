/* "You": your channel, history, saved collections, your content, and everything account-related. */
import { Link, useSearchParams } from "react-router-dom";
import { Icon } from "../../icons";
import { useMe, useStore } from "../../store";
import type { Post } from "../../types";
import { Avatar, Empty } from "../../ui";
import { kindOf } from "../core";
import { CRUNCH_URL } from "../crunch";
import { linkOf, PostCard, ShortTile, Thumb } from "../kit";

function Shelf({ title, to, children }: { title: string; to?: string; children: React.ReactNode }) {
  return (
    <section className="mb-6">
      <div className="mb-3 flex items-center justify-between"><h2 className="text-[18px] font-bold">{title}</h2>{to && <Link to={to} className="rounded-full border border-[#3f3f3f] px-3 py-1 text-xs font-semibold">View all</Link>}</div>
      <div className="no-scrollbar -mx-3 flex gap-3 overflow-x-auto px-3">{children}</div>
    </section>
  );
}
const Mini = ({ p }: { p: Post }) => (
  <Link to={linkOf(p)} className="w-40 shrink-0">
    <Thumb p={p} className={`w-full overflow-hidden rounded-xl ${kindOf(p) === "video" ? "aspect-video" : "aspect-square"}`} size="text-3xl" />
    <b className="mt-1.5 line-clamp-2 text-[13px] font-medium leading-snug">{p.title || p.text}</b><span className="text-[11px] text-brown">{p.userName}</span>
  </Link>
);

export default function You() {
  const me = useMe()!; const watch = useStore((s) => s.watch); const posts = useStore((s) => s.posts); const collections = useStore((s) => s.collections); const savedPosts = useStore((s) => s.savedPosts);
  const liked = useStore((s) => s.likedPosts); const unreadReq = useStore((s) => s.followRequests.filter((r) => r.to === me.id).length);
  const history = Object.entries(watch).sort((a, b) => Date.parse(b[1].at) - Date.parse(a[1].at)).map(([id]) => posts.find((p) => p.id === id)).filter((p): p is Post => !!p).slice(0, 12);
  const mine = posts.filter((p) => p.userId === me.id);
  const row = (icon: string, label: string, to: string, sub?: string, ext?: boolean) => {
    const inner = <><Icon n={icon} size={22} /><span className="flex-1"><span className="block text-[15px]">{label}</span>{sub && <span className="block text-xs text-brown">{sub}</span>}</span><Icon n="back" size={16} className="rotate-180 opacity-50" /></>;
    return ext ? <a key={label} href={to} target="_blank" rel="noopener" className="press flex items-center gap-5 px-1 py-3.5">{inner}</a> : <Link key={label} to={to} className="press flex items-center gap-5 px-1 py-3.5">{inner}</Link>;
  };
  return (
    <div className="pt-3">
      <Link to={`/u/${me.id}`} className="mb-6 flex items-center gap-4">
        <Avatar emoji={me.emoji} size={72} />
        <span className="min-w-0"><b className="block truncate text-2xl font-bold">{me.name}</b><span className="text-sm text-brown">{me.handle} · View channel ›</span></span>
      </Link>
      <Shelf title="History" to="/history">{history.length ? history.map((p) => <Mini key={p.id} p={p} />) : <p className="text-sm text-brown">Videos and Shorts you watch show up here.</p>}</Shelf>
      <Shelf title="Playlists" to="/saved">
        <Link to="/saved?c=liked" className="w-40 shrink-0"><span className="grid aspect-video w-full place-items-center rounded-xl bg-[#272727]"><Icon n="thumb" size={28} /></span><b className="mt-1.5 block text-[13px] font-medium">Liked</b><span className="text-[11px] text-brown">{liked.length} items</span></Link>
        <Link to="/saved" className="w-40 shrink-0"><span className="grid aspect-video w-full place-items-center rounded-xl bg-[#272727]"><Icon n="bookmark" size={28} /></span><b className="mt-1.5 block text-[13px] font-medium">Saved</b><span className="text-[11px] text-brown">{savedPosts.length} items</span></Link>
        {collections.map((c) => { const first = posts.find((p) => p.id === c.items.find((i) => i.kind === "post")?.id); return <Link key={c.id} to={`/saved?c=${c.id}`} className="w-40 shrink-0">{first ? <Thumb p={first} className="aspect-video w-full overflow-hidden rounded-xl" size="text-3xl" /> : <span className="grid aspect-video w-full place-items-center rounded-xl bg-[#272727]"><Icon n="folder" size={28} /></span>}<b className="mt-1.5 block truncate text-[13px] font-medium">{c.name}</b><span className="text-[11px] text-brown">{c.isPublic ? "Public" : "Private"} · {c.items.length}</span></Link>; })}
      </Shelf>
      {mine.length > 0 && <Shelf title="Your uploads" to={`/u/${me.id}`}>{mine.slice(0, 10).map((p) => <Mini key={p.id} p={p} />)}</Shelf>}
      <div className="divide-y divide-[#ffffff14] border-t border-[#ffffff14]">
        {row("play", "Your channel", `/u/${me.id}`)}
        {row("chart", "Your analytics", "/analytics", "Views, watch time, followers")}
        {row("history", "Watch history", "/history")}
        {row("note", "Drafts", "/create/drafts")}
        {row("msg", "Messages", "/messages")}
        {row("bell", "Notifications", "/notifications", unreadReq ? `${unreadReq} follow request${unreadReq === 1 ? "" : "s"}` : undefined)}
        {row("people", "Communities", "/?chip=communities")}
        {row("settings", "Settings", "/settings", "Privacy, comments, messages, recommendations")}
        {row("shield", "Safety Center", "/safety")}
        {me.role === "admin" && row("shield", "Moderation", "/moderation")}
        {row("chefhat", "Open Crunch", CRUNCH_URL, "Recipes, Food Combiner, Marketplace", true)}
      </div>
    </div>
  );
}

export function Saved() {
  const posts = useStore((s) => s.posts); const savedPosts = useStore((s) => s.savedPosts); const liked = useStore((s) => s.likedPosts); const collections = useStore((s) => s.collections);
  const [sp] = useSearchParams(); const c = sp.get("c");
  const col = collections.find((x) => x.id === c);
  const ids = c === "liked" ? liked : col ? col.items.filter((i) => i.kind === "post").map((i) => i.id) : savedPosts;
  const items = ids.map((id) => posts.find((p) => p.id === id)).filter((p): p is Post => !!p);
  const title = c === "liked" ? "Liked" : col?.name ?? "Saved";
  return (
    <div className="pt-3">
      <h1 className="mb-1 text-2xl font-bold">{title}</h1><p className="mb-4 text-sm text-brown">{items.length} item{items.length === 1 ? "" : "s"} · Private</p>
      <div className="no-scrollbar -mx-3 mb-4 flex gap-2 overflow-x-auto px-3"><Link to="/saved" className="pick shrink-0" aria-pressed={!c}>Saved</Link><Link to="/saved?c=liked" className="pick shrink-0" aria-pressed={c === "liked"}>Liked</Link>{collections.map((x) => <Link key={x.id} to={`/saved?c=${x.id}`} className="pick shrink-0" aria-pressed={c === x.id}>{x.name}</Link>)}</div>
      {!items.length ? <Empty emoji="🔖" title="Nothing here yet" text="Tap the save or like buttons on anything you want to find again." /> : (
        <div className="grid gap-4">
          {items.filter((p) => kindOf(p) === "short" && p.media).length > 0 && <div className="grid grid-cols-3 gap-2">{items.filter((p) => kindOf(p) === "short" && p.media).map((p) => <ShortTile key={p.id} p={p} />)}</div>}
          {items.filter((p) => kindOf(p) === "video").map((p) => <Link key={p.id} to={linkOf(p)} className="flex gap-3"><Thumb p={p} className="aspect-video w-40 shrink-0 overflow-hidden rounded-xl" /><span className="min-w-0"><b className="line-clamp-2 text-sm font-medium">{p.title || p.text}</b><span className="text-xs text-brown">{p.userName}</span></span></Link>)}
          {items.filter((p) => !(kindOf(p) === "short" && p.media) && kindOf(p) !== "video").map((p) => <PostCard key={p.id} p={p} />)}
        </div>
      )}
    </div>
  );
}

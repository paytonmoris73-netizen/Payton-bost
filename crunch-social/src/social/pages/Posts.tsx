/* Posts tab: stories, a "What's cooking?" box, filters and the posts feed (photos, recipes, reviews, polls, questions…). */
import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Icon } from "../../icons";
import { useMe, useStore } from "../../store";
import type { Post } from "../../types";
import { Avatar } from "../../ui";
import { chronological, kindOf, rankFeed } from "../core";
import { PostCard, useIncremental, useVisiblePosts } from "../kit";
import { StoriesRow, StoryComposer, StoryViewer, useStoryGroups } from "../Stories";

const FILTERS = [["all", "All"], ["photo", "Photos"], ["recipe", "Recipes"], ["combo", "Combos"], ["review", "Reviews"], ["question", "Questions"], ["poll", "Polls"], ["tip", "Tips"], ["progress", "Progress"], ["latest", "Latest"]] as const;

export default function Posts() {
  const me = useMe()!; const [sp, setSp] = useSearchParams(); const f = sp.get("f") ?? "all"; const story = sp.get("story"); const groups = useStoryGroups();
  const visible = useVisiblePosts(); const dislikes = useStore((s) => s.dislikes);
  const set = (k: string, v: string | null) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); setSp(n, { replace: true }); };
  const list = useMemo(() => {
    const s = useStore.getState();
    const pool = visible.filter((p) => kindOf(p) === "post" && !dislikes.includes(p.id) && (f === "all" || f === "latest" || (f === "photo" ? !!(p.images?.length || p.media?.kind === "image") : f === "recipe" ? !!p.recipeId || p.postType === "recipe" : p.postType === f)));
    return f === "latest" ? chronological(pool) : rankFeed(pool, { now: Date.now(), meId: me.id, interests: s.interests, following: new Set(s.following), seen: {}, notInterested: s.notInterested });
  }, [f, visible.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const byId = new Map(visible.map((p) => [p.id, p]));
  const posts = list.map((p) => byId.get(p.id)).filter((p): p is Post => !!p);
  const page = useIncremental(posts.length, 6, f);
  return (
    <div className="pt-2">
      <StoriesRow onNew={() => set("story", "new")} openUser={(id) => set("story", id)} />
      <Link to="/create/post" className="mb-3 flex items-center gap-3 rounded-2xl bg-[#ffffff0b] p-3">
        <Avatar emoji={me.emoji} size={36} /><span className="flex-1 text-sm text-brown">What's cooking, {me.name.split(" ")[0]}?</span>
        <span className="grid h-9 w-9 place-items-center rounded-full bg-[#272727]"><Icon n="image" size={18} /></span><span className="grid h-9 w-9 place-items-center rounded-full bg-[#272727]"><Icon n="chart" size={18} /></span>
      </Link>
      <div className="no-scrollbar -mx-3 mb-3 flex gap-2 overflow-x-auto px-3 py-1">{FILTERS.map(([id, l]) => <button key={id} type="button" className="pick shrink-0" aria-pressed={f === id} onClick={() => set("f", id === "all" ? null : id)}>{l}</button>)}</div>
      {posts.length ? <div className="grid gap-4">{posts.slice(0, page.n).map((p) => <PostCard key={p.id} p={p} />)}{page.sentinel ?? <p className="py-6 text-center text-sm text-brown">You're all caught up</p>}</div>
        : <div className="grid place-items-center px-6 py-16 text-center"><span className="mb-3 grid h-16 w-16 place-items-center rounded-full bg-[#272727]"><Icon n="image" size={28} /></span><b className="text-lg">No posts like that yet</b><Link to="/create/post" className="btn-dark mt-4">Create a post</Link></div>}
      <StoryComposer open={story === "new"} onClose={() => set("story", null)} />
      {story && story !== "new" && groups.some((g) => g.userId === story) && <StoryViewer order={groups} start={story} onClose={() => set("story", null)} />}
    </div>
  );
}

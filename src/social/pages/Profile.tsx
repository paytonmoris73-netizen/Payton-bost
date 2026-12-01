import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CREATORS } from "../../data";
import { Segmented } from "../../glass";
import { G, Icon } from "../../icons";
import { fileToJpeg } from "../../photos";
import { ReportDialog } from "../../safetyUi";
import { ageOf, useCatalogue, useMe, useOwnedIds, useStore } from "../../store";
import type { Post } from "../../types";
import { Avatar, Empty, Modal, RecipeCard, Stars, ask, toast } from "../../ui";
import { fmtCount, fmtDuration, kindOf, postTime, storyLive, visibleComments } from "../core";
import { FollowButton, linkOf, PostCard, ShortTile, Thumb, useVisiblePosts, Verified, VideoCard } from "../kit";
import { prefsOf } from "../slice";
import { StoryViewer } from "../Stories";
import { useCommunities } from "./Communities";

const TABS = ["Shorts", "Videos", "Posts", "Recipes", "Collections", "About"] as const;

function useFollowers(id: string) {
  const following = useStore((s) => s.following); const by = useStore((s) => s.followingBy); const session = useStore((s) => s.session);
  return useMemo(() => {
    const set = new Set<string>(); if (following.includes(id) && session) set.add(session);
    Object.entries(by).forEach(([who, list]) => who !== session && list.includes(id) && set.add(who));
    return [...set];
  }, [following, by, session, id]);
}

export default function SocialProfile() {
  const { id = "" } = useParams(); const me = useMe()!; const nav = useNavigate();
  const acct = useStore((s) => s.accounts.find((a) => a.id === id)); const c = CREATORS.find((x) => x.id === id);
  const visit = useStore((s) => s.visitProfile); const openThread = useStore((s) => s.openThread); const block = useStore((s) => s.block); const unblock = useStore((s) => s.unblock);
  const mute = useStore((s) => s.mute); const unmute = useStore((s) => s.unmute); const restrict = useStore((s) => s.restrict); const unrestrict = useStore((s) => s.unrestrict);
  const blocks = useStore((s) => s.blocks); const mutes = useStore((s) => s.mutes); const restricted = useStore((s) => s.restricted); const iFollow = useStore((s) => s.following.includes(id)); const followingBy = useStore((s) => s.followingBy);
  const visible = useVisiblePosts({ includeMuted: true }); const cat = useCatalogue(); const owned = useOwnedIds(); const collections = useStore((s) => s.collections); const allPosts = useStore((s) => s.posts);
  const stories = useStore((s) => s.stories); const communities = useCommunities(); const members = useStore((s) => s.communityMembers);
  const [tab, setTab] = useState<(typeof TABS)[number] | "Archive">("Shorts"); const [edit, setEdit] = useState(false); const [more, setMore] = useState(false); const [rep, setRep] = useState(false); const [archive, setArchive] = useState<string | null>(null);
  const followers = useFollowers(id);
  useEffect(() => { if (id) visit(id); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const mine = id === me.id;
  const posts = useMemo(() => visible.filter((p) => p.userId === id).sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || postTime(b) - postTime(a)), [visible, id]);
  useEffect(() => { const first = (["Shorts", "Videos", "Posts"] as const).find((t) => posts.some((p) => kindOf(p) === ({ Shorts: "short", Videos: "video", Posts: "post" } as const)[t])); if (first) setTab(first); else if (!mine) setTab("Recipes"); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!acct && !c) return <Empty emoji="🔍" title="Creator not found" action={<Link to="/social" className="btn-primary">Back to Social</Link>} />;
  const prefs = prefsOf(acct); const name = c?.name ?? acct!.name; const handle = c?.handle ?? acct!.handle; const emoji = c?.emoji ?? acct!.emoji; const hue = c?.hue ?? 30; const bio = (c?.bio ?? acct?.bio) || "";
  const blockedByThem = (blocks[id] ?? []).includes(me.id); const iBlocked = (blocks[me.id] ?? []).includes(id); const muted = (mutes[me.id] ?? []).includes(id); const isRestricted = (restricted[me.id] ?? []).includes(id);
  if (blockedByThem) return <Empty emoji="🚫" title="Profile not available" text="This account isn't available to you." />;
  const locked = !mine && !!acct && (prefs.privateAccount || !acct.privacy.publicProfile) && !iFollow;
  const recipes = cat.filter((r) => r.creatorId === id && (r.status === "published" || mine));
  const followerCount = (c?.followers ?? 0) + followers.length;
  const followingCount = acct ? (mine ? useStore.getState().following.length : (followingBy[id] ?? []).length) : null;
  const totalLikes = allPosts.filter((p) => p.userId === id).reduce((t, p) => t + p.likes, 0);
  const featured = prefs.featuredIds.map((fid) => posts.find((p) => p.id === fid)).filter((p): p is Post => !!p);
  const theirTheyCanDM = !acct || (prefs.whoCanMessage === "everyone" || (prefs.whoCanMessage === "followers" && (followingBy[id] ?? []).includes(me.id))) && acct.privacy.allowDMs;
  const archived = mine ? stories.filter((s) => s.userId === me.id).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)) : [];
  const liveStory = stories.some((s) => s.userId === id && storyLive(s));
  const pubCollections = collections.filter((x) => mine || x.isPublic);
  const tabs = mine ? [...TABS, "Archive" as const] : TABS;
  const list = (k: "short" | "video" | "post") => posts.filter((p) => kindOf(p) === k);
  const message = () => { const t = openThread({ id, name, emoji }); nav(`/messages?t=${t}`); };

  return (
    <div>
      <div className="card overflow-hidden">
        <div className="profile-cover relative h-36 md:h-52" style={{ "--h": hue, backgroundImage: prefs.cover ? `url(${prefs.cover})` : undefined } as CSSProperties}>
          {mine && <button type="button" onClick={() => setEdit(true)} className="press absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full glass-dark px-3 py-1.5 text-xs font-bold"><Icon n="camera" size={14} /> Edit cover</button>}
        </div>
        <div className="relative px-5 pb-5">
          <div className="-mt-12 flex flex-wrap items-end gap-4">
            <Link to={liveStory ? `/social?story=${id}` : "#"} className={`rounded-full p-[3px] ${liveStory ? "story-ring" : "bg-ivory"}`} aria-label={liveStory ? `View ${name}'s story` : undefined}><span className="block rounded-full bg-ivory p-[3px]"><Avatar emoji={emoji} hue={hue} size={96} /></span></Link>
            <div className="min-w-0 flex-1 pb-1">
              <h1 className="h-display flex items-center gap-2 text-3xl">{name}{c?.verified && <Verified size={20} />}</h1>
              <p className="text-sm text-brown">{handle}{acct && prefs.privateAccount && <> · <Icon n="lock" size={12} className="inline" /> Private</>}{mine && " · This is you"}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {mine ? <>
                <button type="button" className="btn-dark" onClick={() => setEdit(true)}><Icon n="edit" size={16} /> Edit profile</button>
                <Link to="/social/analytics" className="btn-ghost"><Icon n="chart" size={16} /> Analytics</Link>
                <Link to="/social/settings" className="btn-ghost !w-11 !p-0" aria-label="Social settings"><Icon n="settings" size={17} /></Link>
              </> : iBlocked ? <button type="button" className="btn-dark" onClick={() => { unblock(id); toast("Unblocked"); }}>Unblock</button> : <>
                <FollowButton id={id} />
                {theirTheyCanDM && <button type="button" className="btn-outline" onClick={message}><Icon n="msg" size={16} /> Message</button>}
                <div className="relative"><button type="button" className="btn-ghost !w-11 !p-0" onClick={() => setMore(!more)} aria-label="More" aria-expanded={more}>···</button>
                  {more && <div role="menu" className="menu pop-in absolute right-0 top-full z-30 mt-1 w-56 [--origin:top_right]">
                    <button type="button" role="menuitem" className="menu-item hover:bg-charcoal/[0.06]" onClick={async () => { setMore(false); try { await navigator.clipboard.writeText(location.origin + `/creator/${id}`); toast("Profile link copied"); } catch { toast("Couldn't copy", "err"); } }}><Icon n="link" size={16} /> Copy profile link</button>
                    <button type="button" role="menuitem" className="menu-item hover:bg-charcoal/[0.06]" onClick={() => { setMore(false); if (muted) unmute(id); else mute(id); toast(muted ? "Unmuted" : "Muted. Their posts won't appear in your feeds."); }}><Icon n="mute" size={16} /> {muted ? "Unmute" : "Mute"}</button>
                    <button type="button" role="menuitem" className="menu-item hover:bg-charcoal/[0.06]" onClick={() => { setMore(false); if (isRestricted) unrestrict(id); else restrict(id); toast(isRestricted ? "Restriction removed" : "Restricted: they can't comment on your posts."); }}><Icon n="shield" size={16} /> {isRestricted ? "Unrestrict" : "Restrict comments"}</button>
                    <button type="button" role="menuitem" className="menu-item text-[#b4452c] hover:bg-charcoal/[0.06]" onClick={() => { setMore(false); setRep(true); }}><Icon n="alert" size={16} /> Report</button>
                    <button type="button" role="menuitem" className="menu-item text-[#b4452c] hover:bg-charcoal/[0.06]" onClick={async () => { setMore(false); if (await ask(`Block ${name}? They won't be able to see your content, comment or message you.`, "Block", true)) { block(id); toast("Blocked"); } }}><Icon n="ban" size={16} /> Block</button>
                  </div>}</div>
              </>}
            </div>
          </div>
          {bio && <p className="mt-3 max-w-2xl whitespace-pre-line text-sm">{bio}</p>}
          {prefs.links.length > 0 && <div className="mt-2 flex flex-wrap gap-3 text-sm">{prefs.links.map((l) => <a key={l} href={l} target="_blank" rel="noopener noreferrer nofollow ugc" className="inline-flex items-center gap-1 font-semibold text-orange-dark hover:underline"><Icon n="link" size={14} /> {l.replace(/^https?:\/\/(www\.)?/, "").slice(0, 40)}</a>)}</div>}
          {c && c.badges.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{c.badges.map((b) => <span key={b} className="chip bg-orange-light"><G g="🏅" /> {b}</span>)}</div>}
          <div className="mt-4 flex flex-wrap gap-6 text-sm">
            <span><b className="text-lg">{fmtCount(followerCount)}</b> <span className="text-brown">follower{followerCount === 1 ? "" : "s"}</span></span>
            {followingCount !== null && <span><b className="text-lg">{fmtCount(followingCount)}</b> <span className="text-brown">following</span></span>}
            <span><b className="text-lg">{fmtCount(totalLikes)}</b> <span className="text-brown">likes</span></span>
            <span><b className="text-lg">{posts.length}</b> <span className="text-brown">posts</span></span>
            {c && c.rating > 0 && <span className="inline-flex items-center gap-1"><b className="text-lg">{c.rating}</b><Stars value={c.rating} size={11} /></span>}
          </div>
          {c && <p className="mt-2 text-[11px] text-brown">Sample Crunch creator. Follower count includes their catalogue following.</p>}
        </div>
      </div>

      {locked ? <div className="mt-6"><Empty emoji="🔒" title="This account is private" text={`Follow ${name} to see their Shorts, videos and posts. They'll get a request.`} action={<FollowButton id={id} />} /></div> : iBlocked ? <div className="mt-6"><Empty emoji="🚫" title={`You blocked ${name}`} text="Unblock to see their content again." /></div> : <>
        {featured.length > 0 && <section className="mt-6"><h2 className="h-display mb-3 text-xl">Featured</h2><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{featured.map((p) => kindOf(p) === "video" ? <VideoCard key={p.id} p={p} /> : <Link key={p.id} to={linkOf(p)} className="card lift flex items-center gap-3 p-3"><Thumb p={p} className="h-20 w-20 shrink-0 rounded-[1rem]" size="text-3xl" /><span className="min-w-0"><b className="line-clamp-2 text-sm">{p.title || p.text}</b><span className="text-xs text-brown">{kindOf(p) === "short" ? "Short" : "Post"} · {fmtCount(p.likes)} likes</span></span></Link>)}</div></section>}
        <Segmented role="tablist" options={tabs} value={tab} onChange={setTab} className="mb-5 mt-6" />
        {tab === "Shorts" && (list("short").length ? <div className="stagger grid grid-cols-3 gap-2 sm:gap-3 md:grid-cols-4 xl:grid-cols-6">{list("short").map((p) => <div key={p.id} className="relative">{p.pinned && <span className="absolute left-2 top-2 z-10 rounded-full accent-fill px-2 py-0.5 text-[10px] font-bold">Pinned</span>}<ShortTile p={p} /></div>)}</div> : <Empty emoji="🎬" title="No Shorts yet" action={mine ? <Link to="/social/create/short" className="btn-primary">Create a Short</Link> : undefined} />)}
        {tab === "Videos" && (list("video").length ? <div className="stagger grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">{list("video").map((p) => <VideoCard key={p.id} p={p} />)}</div> : <Empty emoji="📺" title="No videos yet" action={mine ? <Link to="/social/create/video" className="btn-primary">Upload a video</Link> : undefined} />)}
        {tab === "Posts" && (list("post").length ? <div className="mx-auto grid max-w-2xl gap-5">{list("post").map((p) => <div key={p.id}>{p.pinned && <p className="mb-1 flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-brown"><Icon n="star" size={12} fill /> Pinned</p>}<PostCard p={p} /></div>)}</div> : <Empty emoji="📸" title="No posts yet" action={mine ? <Link to="/social/create/post" className="btn-primary">Create a post</Link> : undefined} />)}
        {tab === "Recipes" && (recipes.length ? <div className="stagger grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">{recipes.map((r) => <RecipeCard key={r.id} r={r} owned={owned.has(r.id)} />)}</div> : <Empty emoji="📝" title="No published recipes yet" action={mine ? <Link to="/creator/new" className="btn-primary">Write a recipe</Link> : undefined} />)}
        {tab === "Collections" && (mine || pubCollections.length ? (pubCollections.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{pubCollections.map((col) => <CollectionCard key={col.id} id={col.id} mine={mine} />)}</div> : <Empty emoji="📁" title="No collections" text="Save anything with the bookmark button to start one." />) : <Empty emoji="📁" title="No public collections" />)}
        {tab === "About" && (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="card p-5 text-sm"><h2 className="h-display mb-2 text-lg">About</h2><p className="whitespace-pre-line">{bio || "No bio yet."}</p>{acct && <p className="mt-3 text-brown">Joined {new Date(acct.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" })} · {acct.level}</p>}<p className="mt-1 text-brown">{recipes.length} recipe{recipes.length === 1 ? "" : "s"} · {list("short").length} Shorts · {list("video").length} videos · {list("post").length} posts</p></div>
            <div className="card p-5 text-sm"><h2 className="h-display mb-2 text-lg">Communities</h2>{communities.filter((x) => x.moderators.includes(id) || (members[x.id] ?? []).includes(id)).map((x) => <Link key={x.id} to={`/social/c/${x.id}`} className="flex items-center gap-2 py-1"><span className="text-lg">{x.emoji}</span><b>{x.name}</b><span className="text-xs text-brown">{x.moderators.includes(id) ? "Moderator" : "Member"}</span></Link>)}{!communities.some((x) => x.moderators.includes(id) || (members[x.id] ?? []).includes(id)) && <p className="text-brown">Not in any communities yet.</p>}</div>
          </div>
        )}
        {tab === "Archive" && mine && (archived.length ? <><p className="mb-3 text-sm text-brown">Only you can see your story archive.</p><div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">{archived.map((s) => <button key={s.id} type="button" onClick={() => setArchive(s.id)} className="story-text-bg press relative aspect-[9/16] overflow-hidden rounded-[1rem] text-left text-[#fff]" style={{ "--h": s.hue } as CSSProperties}>{s.media && <ArchiveThumb id={s.media.id} kind={s.media.kind} />}<span className="absolute inset-x-1.5 bottom-1.5 text-[11px] font-semibold drop-shadow">{new Date(s.at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}{storyLive(s) ? " · live" : ""}</span></button>)}</div></> : <Empty emoji="📸" title="No stories yet" text={prefsOf(me).archiveStories ? "Stories you post are kept here after they disappear." : "Story archive is off in Social settings."} />)}
      </>}
      {mine && <EditProfile open={edit} onClose={() => setEdit(false)} posts={posts} />}
      <ReportDialog open={rep} onClose={() => setRep(false)} kind="creator" targetId={id} title={`Report ${name}`} />
      {archive && <StoryViewer archive order={[{ userId: me.id, list: archived.filter((s) => s.id === archive) }]} start={me.id} onClose={() => setArchive(null)} />}
      {mine && ageOf(me) < 18 && <p className="mt-6 text-xs text-brown">Because you're under 18, your account is private by default and only people you follow back can message you.</p>}
    </div>
  );
}
function ArchiveThumb({ id, kind }: { id: string; kind: "image" | "video" }) { return kind === "image" ? <Thumb p={{ id, media: { kind, id }, thumb: id } as Post} className="absolute inset-0 h-full w-full" /> : <Thumb p={{ id, media: { kind, id }, hue: 30, emoji: "🎬" } as Post} className="absolute inset-0 h-full w-full" />; }

function CollectionCard({ id, mine }: { id: string; mine: boolean }) {
  const col = useStore((s) => s.collections.find((c) => c.id === id)); const posts = useStore((s) => s.posts); const cat = useCatalogue(); const rename = useStore((s) => s.renameCollection); const del = useStore((s) => s.deleteCollection);
  const [open, setOpen] = useState(false);
  if (!col) return null;
  const items = col.items.map((i) => (i.kind === "post" ? { i, p: posts.find((p) => p.id === i.id) } : { i, r: cat.find((r) => r.id === i.id) })).filter((x) => ("p" in x ? x.p : "r" in x ? x.r : false));
  return (
    <div className="card overflow-hidden">
      <button type="button" onClick={() => setOpen(true)} className="grid aspect-[2/1] w-full grid-cols-3 gap-0.5 bg-cream">{[0, 1, 2].map((k) => { const x = items[k]; return <span key={k} className="relative block overflow-hidden">{x && "p" in x && x.p ? <Thumb p={x.p} className="h-full w-full" size="text-3xl" /> : x && "r" in x && x.r ? <span className="grid h-full place-items-center text-3xl">{x.r.emoji}</span> : <span className="block h-full bg-charcoal/[0.04]" />}</span>; })}</button>
      <div className="flex items-center gap-2 p-3"><button type="button" onClick={() => setOpen(true)} className="min-w-0 flex-1 text-left"><b className="block truncate">{col.name}</b><span className="text-xs text-brown">{col.items.length} saved · {col.isPublic ? "Public" : "Private"}</span></button>
        {mine && <button type="button" className="btn-ghost !px-3 !py-1.5 !text-xs" onClick={() => rename(col.id, col.name, !col.isPublic)}>{col.isPublic ? "Make private" : "Make public"}</button>}
        {mine && <button type="button" className="btn-ghost !h-8 !w-8 !p-0" aria-label="Delete collection" onClick={async () => { if (await ask(`Delete “${col.name}”? Saved items stay saved.`, "Delete", true)) del(col.id); }}><Icon n="close" size={14} /></button>}</div>
      <Modal open={open} onClose={() => setOpen(false)} title={col.name} wide>
        {!items.length ? <p className="py-6 text-center text-sm text-brown">Nothing saved here yet.</p> : <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{items.map((x) => "p" in x && x.p ? <Link key={x.i.id} to={linkOf(x.p)} onClick={() => setOpen(false)} className="tile block overflow-hidden rounded-[1.1rem]"><Thumb p={x.p} className="aspect-square w-full" size="text-4xl" /><span className="block truncate p-2 text-xs font-semibold">{x.p.title || x.p.text}</span></Link> : "r" in x && x.r ? <RecipeCard key={x.i.id} r={x.r} compact /> : null)}</div>}
      </Modal>
    </div>
  );
}

const EMOJIS = ["🍳", "🧑‍🍳", "👩‍🍳", "👨‍🍳", "🧁", "🍜", "🍝", "🥗", "🍕", "🌮", "🍣", "🥐", "🍰", "🍔", "🥑", "🌶️"];
function EditProfile({ open, onClose, posts }: { open: boolean; onClose: () => void; posts: Post[] }) {
  const me = useMe()!; const update = useStore((s) => s.updateAccount); const setSocial = useStore((s) => s.setSocial); const prefs = prefsOf(me);
  const [emoji, setEmoji] = useState(me.emoji); const [bio, setBio] = useState(me.bio); const [cover, setCover] = useState(prefs.cover); const [links, setLinks] = useState<string[]>(prefs.links.length ? prefs.links : [""]); const [featured, setFeatured] = useState<string[]>(prefs.featuredIds);
  useEffect(() => { if (open) { setEmoji(me.emoji); setBio(me.bio); setCover(prefs.cover); setLinks(prefs.links.length ? prefs.links : [""]); setFeatured(prefs.featuredIds); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = () => {
    const clean = links.map((l) => l.trim()).filter(Boolean).map((l) => (/^https?:\/\//i.test(l) ? l : "https://" + l));
    const bad = clean.find((l) => { try { const u = new URL(l); return !/^https?:$/.test(u.protocol) || !u.hostname.includes("."); } catch { return true; } });
    if (bad) return toast(`“${bad}” isn't a valid web link.`, "err");
    update({ emoji, bio: bio.slice(0, 300) }); setSocial({ cover, links: clean.slice(0, 4), featuredIds: featured.slice(0, 3) }); toast("Profile updated"); onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title="Edit profile" wide>
      <div className="space-y-4">
        <div><span className="label">Cover image</span><div className="profile-cover relative h-28 overflow-hidden rounded-[1.2rem]" style={{ "--h": 30, backgroundImage: cover ? `url(${cover})` : undefined } as CSSProperties}><div className="absolute bottom-2 right-2 flex gap-2"><label className="press cursor-pointer rounded-full glass-dark px-3 py-1.5 text-xs font-bold">Upload<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; try { setCover(await fileToJpeg(f, 1400, 0.78)); } catch (er) { toast((er as Error).message, "err"); } }} /></label>{cover && <button type="button" className="press rounded-full glass-dark px-3 py-1.5 text-xs font-bold" onClick={() => setCover(undefined)}>Remove</button>}</div></div></div>
        <div><span className="label">Profile picture</span><div className="flex flex-wrap gap-1.5">{EMOJIS.map((e) => <button key={e} type="button" onClick={() => setEmoji(e)} aria-pressed={emoji === e} className={`press grid h-11 w-11 place-items-center rounded-full text-xl ${emoji === e ? "sel-fill" : "tile"}`}>{e}</button>)}</div></div>
        <label className="block"><span className="label">Bio</span><textarea className="input" rows={3} value={bio} maxLength={300} onChange={(e) => setBio(e.target.value)} placeholder="What do you love to cook?" /><span className="text-[11px] text-brown">{bio.length}/300</span></label>
        <div><span className="label">Links</span>{links.map((l, i) => <div key={i} className="mb-2 flex gap-2"><input className="input" value={l} onChange={(e) => setLinks(links.map((x, j) => (j === i ? e.target.value : x)))} placeholder="yourblog.com" aria-label={`Link ${i + 1}`} /><button type="button" className="btn-ghost !w-11 shrink-0 !p-0" onClick={() => setLinks(links.filter((_, j) => j !== i))} aria-label="Remove link"><G g="✕" size={13} /></button></div>)}{links.length < 4 && <button type="button" className="btn-ghost !py-1.5 !text-sm" onClick={() => setLinks([...links, ""])}><G g="＋" /> Add link</button>}</div>
        <div><span className="label">Featured content (up to 3)</span>{posts.length ? <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{posts.slice(0, 15).map((p) => { const on = featured.includes(p.id); return <button key={p.id} type="button" aria-pressed={on} onClick={() => setFeatured(on ? featured.filter((x) => x !== p.id) : featured.length < 3 ? [...featured, p.id] : featured)} className={`press relative overflow-hidden rounded-[1rem] ${on ? "ring-2 ring-orange ring-offset-2 ring-offset-ivory" : ""}`}><Thumb p={p} className="aspect-square w-full" size="text-2xl" />{on && <span className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full accent-fill"><Icon n="check" size={13} /></span>}</button>; })}</div> : <p className="text-sm text-brown">Post something first.</p>}<p className="mt-1 text-[11px] text-brown">Pin individual posts from their ··· menu.</p></div>
        <p className="text-xs text-brown">Change your name, handle and privacy in <Link to="/settings" className="underline">Settings</Link> and <Link to="/social/settings" className="underline">Social settings</Link>.</p>
        <button type="button" className="btn-primary w-full" onClick={save}>Save profile</button>
      </div>
    </Modal>
  );
}

/* ---------- analytics (only numbers the app actually tracks) ---------- */
export function Analytics() {
  const me = useMe()!; const allMine = useStore((s) => s.posts); const posts = useMemo(() => allMine.filter((p) => p.userId === me.id), [allMine, me.id]); const events = useStore((s) => s.followEvents); const visits = useStore((s) => s.profileVisits[me.id] ?? 0);
  const saved = useStore((s) => s.saved); const cat = useCatalogue(); const [range, setRange] = useState<"7" | "30" | "90">("30"); const [table, setTable] = useState(false); const [hover, setHover] = useState<number | null>(null);
  const views = posts.reduce((t, p) => t + (p.views ?? 0), 0); const watchMs = posts.reduce((t, p) => t + (p.watchMs ?? 0), 0);
  const vids = posts.filter((p) => (kindOf(p) === "video" || kindOf(p) === "short") && p.duration && (p.views ?? 0) > 0);
  const retention = vids.length ? vids.reduce((t, p) => t + Math.min(1, (p.watchMs ?? 0) / 1000 / ((p.views ?? 1) * (p.duration ?? 1))), 0) / vids.length : null;
  const inter = (p: Post) => p.likes + visibleComments(p).length + p.saves + (p.shares ?? 0);
  const engagement = posts.reduce((t, p) => t + inter(p), 0);
  const myRecipes = cat.filter((r) => r.creatorId === me.id);
  const recipeSaves = myRecipes.filter((r) => saved.includes(r.id)).length + posts.filter((p) => p.recipeId).reduce((t, p) => t + p.saves, 0);
  const days = Number(range); const now = Date.now();
  const series = useMemo(() => {
    const out = Array.from({ length: days }, (_, i) => { const d = new Date(now - (days - 1 - i) * 864e5); return { label: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }), key: d.toDateString(), gained: 0, lost: 0 }; });
    events.filter((e) => e.to === me.id).forEach((e) => { const k = new Date(e.at).toDateString(); const b = out.find((x) => x.key === k); if (b) { if (e.on) b.gained++; else b.lost++; } });
    return out;
  }, [events, days]); // eslint-disable-line react-hooks/exhaustive-deps
  const max = Math.max(1, ...series.map((s) => s.gained));
  const top = [...posts].sort((a, b) => inter(b) + (b.views ?? 0) / 10 - (inter(a) + (a.views ?? 0) / 10)).slice(0, 6);
  const topMax = Math.max(1, ...top.map(inter));
  const tile = (label: string, value: string, sub?: string) => <div className="card p-4"><span className="text-xs font-semibold uppercase tracking-wide text-brown">{label}</span><b className="mt-1 block text-[1.9rem] leading-none tabular-nums">{value}</b>{sub && <span className="mt-1 block text-xs text-brown">{sub}</span>}</div>;
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><h1 className="h-display text-[2rem] md:text-[2.6rem]">Creator analytics</h1><p className="text-sm text-brown">Private to you. Counts come from activity Crunch tracked on this device; nothing is estimated.</p></div><Link to={`/creator/${me.id}`} className="btn-ghost">View profile</Link></div>
      {!posts.length ? <Empty emoji="📊" title="No content yet" text="Post a Short, video or post and its views, watch time and engagement appear here." action={<Link to="/social/create/short" className="btn-primary">Create something</Link>} /> : <>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {tile("Views", fmtCount(views), `${posts.length} items`)}
          {tile("Watch time", watchMs >= 36e5 ? `${(watchMs / 36e5).toFixed(1)} h` : fmtDuration(watchMs / 1000), "Shorts and videos")}
          {tile("Avg. retention", retention === null ? "—" : `${Math.round(retention * 100)}%`, retention === null ? "Needs video views" : "Share of each video watched")}
          {tile("Engagement", fmtCount(engagement), views ? `${((engagement / views) * 100).toFixed(1)}% of views` : "Reactions, comments, saves, shares")}
          {tile("Profile visits", fmtCount(visits))}
          {tile("Recipe saves", fmtCount(recipeSaves), `${myRecipes.length} recipe${myRecipes.length === 1 ? "" : "s"}`)}
          {tile("New followers", fmtCount(series.reduce((t, s) => t + s.gained, 0)), `last ${days} days`)}
          {tile("Completed views", fmtCount(posts.reduce((t, p) => t + (p.completions ?? 0), 0)), "Watched 90% or more")}
        </div>
        <section className="card mt-5 p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="h-display text-xl">Follower growth</h2><div className="flex items-center gap-2"><Segmented size="sm" label="Range" options={[{ value: "7", label: "7 days" }, { value: "30", label: "30 days" }, { value: "90", label: "90 days" }]} value={range} onChange={setRange} /><button type="button" className="btn-ghost !px-3 !py-1.5 !text-xs" onClick={() => setTable(!table)}>{table ? "Chart" : "Table"}</button></div></div>
          {table ? <div className="max-h-72 overflow-y-auto"><table className="w-full text-sm"><thead><tr className="text-left text-xs text-brown"><th className="py-1">Day</th><th>New followers</th><th>Unfollows</th></tr></thead><tbody>{series.filter((s) => s.gained || s.lost).map((s) => <tr key={s.key} className="border-t border-charcoal/[0.06]"><td className="py-1.5">{s.label}</td><td className="tabular-nums">{s.gained}</td><td className="tabular-nums">{s.lost}</td></tr>)}{!series.some((s) => s.gained || s.lost) && <tr><td colSpan={3} className="py-4 text-center text-brown">No follows in this range.</td></tr>}</tbody></table></div> : (
            <div className="relative">
              {hover !== null && <div className="pointer-events-none absolute -top-1 z-10 -translate-x-1/2 rounded-lg bg-charcoal px-2 py-1 text-xs font-semibold text-ivory shadow" style={{ left: `${((hover + 0.5) / days) * 100}%` }}>{series[hover].label}: {series[hover].gained} new{series[hover].lost ? `, ${series[hover].lost} left` : ""}</div>}
              <svg viewBox={`0 0 ${days * 10} 120`} preserveAspectRatio="none" className="h-40 w-full" role="img" aria-label={`New followers per day over the last ${days} days`}>
                <line x1="0" y1="119" x2={days * 10} y2="119" stroke="rgb(var(--charcoal) / 0.12)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                {series.map((s, i) => { const h = (s.gained / max) * 104; return <g key={s.key} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}><rect x={i * 10} y="0" width="10" height="120" fill="transparent" />{s.gained > 0 && <rect x={i * 10 + 1} y={119 - h} width="8" height={h} rx="2" fill="rgb(var(--orange))" opacity={hover === null || hover === i ? 1 : 0.55} />}</g>; })}
              </svg>
              <div className="mt-1 flex justify-between text-[11px] text-brown"><span>{series[0].label}</span><span>Today</span></div>
              {max === 1 && !series.some((s) => s.gained) && <p className="absolute inset-0 grid place-items-center text-sm text-brown">No new followers in this range yet.</p>}
            </div>
          )}
        </section>
        <section className="card mt-5 p-5">
          <h2 className="h-display mb-3 text-xl">Popular content</h2>
          <ul className="space-y-3">{top.map((p) => <li key={p.id}><Link to={linkOf(p)} className="flex items-center gap-3"><Thumb p={p} className="h-12 w-12 shrink-0 rounded-[0.8rem]" size="text-xl" /><span className="min-w-0 flex-1"><span className="flex items-baseline justify-between gap-2"><b className="truncate text-sm">{p.title || p.text}</b><span className="shrink-0 text-xs tabular-nums text-brown">{inter(p)} interactions · {fmtCount(p.views ?? 0)} views</span></span><span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-charcoal/[0.07]"><span className="block h-full rounded-full bg-orange" style={{ width: `${(inter(p) / topMax) * 100}%` }} /></span><span className="mt-0.5 block text-[11px] text-brown">{kindOf(p) === "short" ? "Short" : kindOf(p) === "video" ? "Video" : "Post"} · {p.likes} reactions · {visibleComments(p).length} comments · {p.saves} saves · {p.shares ?? 0} shares</span></span></Link></li>)}</ul>
        </section>
      </>}
      <p className="mt-6 text-xs text-brown">In this build, analytics reflect activity on this device. With the Crunch backend (docs/BACKEND.md) the same numbers are aggregated from every viewer.</p>
    </div>
  );
}

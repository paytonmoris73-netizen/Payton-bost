/* Store actions for Crunch Social, spread into the main store (same pattern as safetyStore.ts).
   Everything runs locally today; docs/BACKEND.md + supabase/migrations/0002_social.sql describe the server version,
   where the same checks (who can comment/message, blocks, private accounts, spam) are enforced by row-level security. */
import { ALL_RECIPES, CREATORS, INGREDIENTS } from "../data";
import { deleteMedia } from "../media";
import type { State } from "../store";
import { blockReason } from "../safetyStore";
import { scanText } from "../safety";
import type { Account, Comment, Community, Draft, FollowRequest, Msg, Notif, Post, Reaction, SavedCollection, SocialPrefs, Story, Thread, WatchEntry } from "../types";
import { commentSpam, featuresOf, learn, parseHashtags, parseMentions, spamCheck, storyLive, type Signal } from "./core";
import { COMMUNITIES } from "./seed";

type Set = (fn: (s: State) => Partial<State> | State) => void;
type Get = () => State;
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const iso = () => new Date().toISOString();

export const DEFAULT_SOCIAL: SocialPrefs = { privateAccount: false, whoCanComment: "everyone", whoCanMessage: "everyone", archiveStories: true, pauseHistory: false, links: [], featuredIds: [] };
export const prefsOf = (a?: Pick<Account, "social"> | null): SocialPrefs => ({ ...DEFAULT_SOCIAL, ...(a?.social ?? {}) });
export const isMinor = (a?: Pick<Account, "birthYear"> | null) => !!a && new Date().getFullYear() - a.birthYear < 18;

export interface SocialState {
  reactions: Record<string, Reaction>; likedComments: string[]; pollVotes: Record<string, string>;
  collections: SavedCollection[]; watch: Record<string, WatchEntry>;
  stories: Story[]; communities: Community[]; communityMembers: Record<string, string[]>;
  followingBy: Record<string, string[]>; followRequests: FollowRequest[]; followEvents: { from: string; to: string; at: string; on: boolean }[];
  blocks: Record<string, string[]>; mutes: Record<string, string[]>; restricted: Record<string, string[]>;
  notInterested: { posts: string[]; users: string[]; tags: string[] }; interests: Record<string, number>; seen: Record<string, number>;
  drafts: Draft[]; profileVisits: Record<string, number>; feedMode: "foryou" | "latest"; dislikes: string[]; toggleDislike: (id: string) => void;

  react: (postId: string, r: Reaction | null) => void;
  addComment: (postId: string, text: string, parentId?: string) => string | null;
  likeComment: (postId: string, commentId: string) => void; pinComment: (postId: string, commentId: string) => void; deleteComment: (postId: string, commentId: string) => void;
  votePoll: (postId: string, optionId: string) => void;
  publish: (p: Parameters<State["addPost"]>[0]) => { result: "posted" | "review" | "blocked"; message: string; id?: string };
  updatePost: (id: string, patch: Partial<Pick<Post, "text" | "title" | "visibility" | "commentMode" | "pinned" | "category" | "audience">>) => void;
  deletePost: (id: string) => void;
  recordView: (id: string, ms: number, fraction: number) => void; recordShare: (id: string) => void;
  setWatch: (id: string, pos: number, dur: number) => void; removeWatch: (id: string) => void; clearWatch: () => void;
  markSeen: (ids: string[]) => void; signal: (postId: string, s: Signal, scale?: number) => void; learnTerms: (terms: string[], s: Signal) => void;
  hideFromMe: (kind: "post" | "user" | "tag", id: string) => void; undoHide: (kind: "post" | "user" | "tag", id: string) => void; resetInterests: () => void;
  createCollection: (name: string, isPublic?: boolean) => string; renameCollection: (id: string, name: string, isPublic: boolean) => void; deleteCollection: (id: string) => void;
  toggleInCollection: (cid: string, item: SavedCollection["items"][number]) => void;
  addStory: (s: Omit<Story, "id" | "userId" | "userName" | "userEmoji" | "at" | "views" | "reactions">) => string | null;
  viewStory: (id: string) => void; reactStory: (id: string, emoji: string) => void; replyStory: (id: string, text: string) => string | null; voteStory: (id: string, side: "a" | "b") => void; deleteStory: (id: string) => void;
  storyVotes: Record<string, "a" | "b">;
  joinCommunity: (id: string) => void; leaveCommunity: (id: string) => void; createCommunity: (c: Pick<Community, "name" | "emoji" | "description" | "guidelines" | "tags">) => string | null; removeFromCommunity: (postId: string) => void;
  toggleFollow: (id: string) => void; approveRequest: (id: string) => void; declineRequest: (id: string) => void; cancelRequest: (to: string) => void; removeFollower: (id: string) => void;
  block: (id: string) => void; unblock: (id: string) => void; mute: (id: string) => void; unmute: (id: string) => void; restrict: (id: string) => void; unrestrict: (id: string) => void;
  saveDraft: (d: Omit<Draft, "at">) => void; deleteDraft: (id: string) => void;
  visitProfile: (id: string) => void; setFeedMode: (m: "foryou" | "latest") => void; setSocial: (p: Partial<SocialPrefs>) => void;
  openThread: (c: { id: string; name: string; emoji: string }) => string; send: (threadId: string, text: string, extra?: Pick<Msg, "image" | "share">) => string | null;
  createGroup: (name: string, members: { id: string; name: string; emoji: string }[]) => string; acceptThread: (id: string) => void; leaveThread: (id: string) => void; readThread: (id: string) => void;
}

export const SOCIAL_DEFAULTS = {
  reactions: {}, likedComments: [], pollVotes: {}, collections: [{ id: "col-fav", name: "Favourites", isPublic: false, items: [] }], watch: {},
  stories: [], communities: [], communityMembers: {}, followingBy: {}, followRequests: [], followEvents: [],
  blocks: {}, mutes: {}, restricted: {}, notInterested: { posts: [], users: [], tags: [] }, interests: {}, seen: {},
  drafts: [], profileVisits: {}, feedMode: "foryou" as const, storyVotes: {}, dislikes: [],
} satisfies Partial<SocialState>;

const NOTIFY_KEY: Record<Notif["type"], string> = { follow: "follows", like: "likes", comment: "comments", reply: "comments", mention: "mentions", share: "likes", request: "follows", purchase: "purchases", post: "creators", community: "communities", recipe: "likes", story: "likes", review: "reviews", challenge: "challenges", update: "updates" };
export const notifCat = (t: Notif["type"]): Notif["cat"] => (["comment", "reply"].includes(t) ? "comments" : ["post", "community"].includes(t) ? "creator" : ["purchase", "update", "challenge", "review"].includes(t) ? "system" : "social");
export const notifKey = (t: Notif["type"]) => NOTIFY_KEY[t];

export function createSocial(set: Set, get: Get) {
  const me = () => get().accounts.find((a) => a.id === get().session) ?? null;
  const acct = (id: string) => get().accounts.find((a) => a.id === id);
  const followingOf = (id: string) => (id === get().session ? get().following : get().followingBy[id] ?? []);
  const blockedEither = (a: string, b: string) => (get().blocks[a] ?? []).includes(b) || (get().blocks[b] ?? []).includes(a);
  const recipeOf = (id?: string) => (id ? [...ALL_RECIPES, ...get().customRecipes].find((r) => r.id === id) : undefined);
  const post = (id: string) => get().posts.find((p) => p.id === id);
  const patchPost = (id: string, fn: (p: Post) => Post) => set((s) => ({ posts: s.posts.map((p) => (p.id === id ? fn(p) : p)) }));

  /** Sends a notification to another account on this device (never to yourself, never across a block). */
  const notifyUser = (to: string | undefined, n: Omit<Notif, "id" | "at" | "read" | "to" | "ts" | "cat">) => {
    const from = get().session;
    if (!to || to === from || !acct(to) || (from && blockedEither(to, from))) return;
    set((s) => ({ notifs: [{ id: uid(), at: "now", ts: iso(), read: false, to, cat: notifCat(n.type), fromId: from ?? undefined, ...n }, ...s.notifs].slice(0, 300) }));
  };
  const signal = (postId: string, sig: Signal, scale = 1) => {
    const p = post(postId); if (!p) return;
    set((s) => ({ interests: learn(s.interests, featuresOf(p, recipeOf(p.recipeId)), sig, scale) }));
  };
  const resolveMentions = (handles: string[]) => handles.map((h) => get().accounts.find((a) => a.handle.toLowerCase() === "@" + h)).filter((a): a is Account => !!a);
  const label = (p: Post) => (p.title || p.text).slice(0, 48) + ((p.title || p.text).length > 48 ? "…" : "");
  const linkOf = (p: Post) => (p.kind === "video" ? `/watch/${p.id}` : !p.kind || p.kind === "short" ? `/shorts?p=${p.id}` : `/p/${p.id}`);

  const react = (postId: string, r: Reaction | null) => {
    const a = me(); const p = post(postId); if (!a || !p) return;
    const prev = get().reactions[postId] ?? (get().likedPosts.includes(postId) ? "like" : undefined);
    if (prev === r) return;
    if (r) set((s) => ({ dislikes: s.dislikes.filter((x) => x !== postId) }));
    const counts = { ...(p.reactions ?? {}) };
    if (prev) counts[prev] = Math.max(0, (counts[prev] ?? 0) - 1);
    if (r) counts[r] = (counts[r] ?? 0) + 1;
    const delta = (r ? 1 : 0) - (prev ? 1 : 0);
    set((s) => {
      const reactions = { ...s.reactions }; if (r) reactions[postId] = r; else delete reactions[postId];
      return { reactions, likedPosts: r ? (s.likedPosts.includes(postId) ? s.likedPosts : [...s.likedPosts, postId]) : s.likedPosts.filter((x) => x !== postId), posts: s.posts.map((x) => (x.id === postId ? { ...x, likes: Math.max(0, x.likes + delta), reactions: counts } : x)) };
    });
    if (r && !prev) { signal(postId, "like"); notifyUser(p.userId, { type: "like", text: `${a.name} reacted ${({ like: "❤️", love: "😍", interesting: "🤔", helpful: "🙌", creative: "🎨" })[r]} to “${label(p)}”`, link: linkOf(p) }); }
  };

  const addComment = (postId: string, text: string, parentId?: string): string | null => {
    const a = me(); const p = post(postId); if (!a || !p) return "Sign in to comment.";
    const t = text.trim(); if (!t) return "Write something first.";
    const why = blockReason(get(), a.id); if (why) return why;
    if (p.userId !== a.id) {
      if (blockedEither(p.userId, a.id)) return "You can't comment on this.";
      const mode = p.commentMode ?? prefsOf(acct(p.userId)).whoCanComment;
      if (mode === "off") return "Comments are turned off for this.";
      if (mode === "followers" && !followingOf(a.id).includes(p.userId) && !(followingOf(p.userId)).includes(a.id)) return "Only people the creator follows back can comment.";
      if ((get().restricted[p.userId] ?? []).includes(a.id)) return "The creator has limited who can comment.";
    }
    const flags = scanText(t); const hard = flags.find((f) => f.level === "block"); if (hard) return "Not posted: " + hard.message;
    const mineRecent = get().posts.flatMap((x) => x.comments.filter((c) => c.userId === a.id));
    const spam = commentSpam(t, mineRecent); if (spam) return spam;
    const c: Comment = { id: uid(), userId: a.id, userName: a.name, text: t.slice(0, 500), at: iso(), likes: 0, parentId, hidden: flags.some((f) => f.level === "review") || undefined };
    patchPost(postId, (x) => ({ ...x, comments: [...x.comments, c] }));
    get().award("comment:" + postId, 2); signal(postId, "comment");
    const parent = parentId ? p.comments.find((k) => k.id === parentId) : undefined;
    if (parent?.userId && parent.userId !== p.userId) notifyUser(parent.userId, { type: "reply", text: `${a.name} replied to your comment: “${t.slice(0, 60)}”`, link: linkOf(p) });
    notifyUser(p.userId, { type: parentId ? "reply" : "comment", text: `${a.name} commented on “${label(p)}”: “${t.slice(0, 60)}”`, link: linkOf(p) });
    resolveMentions(parseMentions(t)).forEach((m) => notifyUser(m.id, { type: "mention", text: `${a.name} mentioned you in a comment`, link: linkOf(p) }));
    return c.hidden ? "Your comment is waiting for a quick safety check." : null;
  };

  const publish: SocialState["publish"] = (p) => {
    const a = me(); if (!a) return { result: "blocked", message: "Sign in first." };
    const text = [p.title, p.text].filter(Boolean).join(" ");
    const spam = spamCheck(text, get().posts.filter((x) => x.userId === a.id)); if (spam) return { result: "blocked", message: spam };
    const hashtags = [...new Set([...(p.hashtags ?? []), ...parseHashtags(text)])].slice(0, 12);
    const mentions = parseMentions(text);
    const out = get().addPost({ ...p, hashtags, mentions, at: iso(), views: 0, watchMs: 0, completions: 0, shares: 0, reactions: {}, audience: isMinor(a) ? "everyone" : p.audience });
    if (out.result === "blocked") return out;
    const id = out.id;
    const np = id ? post(id) : undefined;
    if (np && out.result === "posted" && np.visibility !== "private") {
      // creator updates for followers who are accounts on this device, and mentions
      get().accounts.filter((x) => x.id !== a.id && followingOf(x.id).includes(a.id)).forEach((f) => notifyUser(f.id, { type: "post", text: `${a.name} posted a new ${np.kind === "video" ? "video" : np.kind === "short" ? "Short" : "post"}: “${label(np)}”`, link: linkOf(np) }));
      resolveMentions(mentions).forEach((m) => notifyUser(m.id, { type: "mention", text: `${a.name} mentioned you in a post`, link: linkOf(np) }));
      if (np.communityId) { const c = communityById(np.communityId); if (c) notifyUser(c.ownerId, { type: "community", text: `New post in ${c.name} from ${a.name}`, link: `/c/${c.id}` }); }
    }
    return { ...out, id };
  };
  const communityById = (id: string) => [...COMMUNITIES, ...get().communities].find((c) => c.id === id);

  const deletePost = (id: string) => {
    const a = me(); const p = post(id); if (!a || !p || (p.userId !== a.id && a.role !== "admin")) return;
    [p.media?.id, p.thumb, p.captionsId, ...(p.images ?? []).map((i) => i.id)].forEach((m) => m && deleteMedia(m));
    set((s) => { const watch = { ...s.watch }; delete watch[id]; return { posts: s.posts.filter((x) => x.id !== id), savedPosts: s.savedPosts.filter((x) => x !== id), watch, collections: s.collections.map((c) => ({ ...c, items: c.items.filter((i) => i.id !== id) })) }; });
  };

  const followNow = (id: string, on: boolean) => {
    const a = me(); if (!a) return;
    set((s) => ({ following: on ? [...new Set([...s.following, id])] : s.following.filter((x) => x !== id), followEvents: [...s.followEvents, { from: a.id, to: id, at: iso(), on }].slice(-2000) }));
    if (on) { notifyUser(id, { type: "follow", text: `${a.name} started following you`, link: `/u/${a.id}` }); set((s) => ({ interests: learn(s.interests, [`u:${id}`], "follow") })); }
  };
  const toggleFollow = (id: string) => {
    const a = me(); if (!a || id === a.id) return;
    if (get().following.includes(id)) return followNow(id, false);
    if (blockedEither(a.id, id)) return;
    const target = acct(id);
    if (target && prefsOf(target).privateAccount) {
      if (get().followRequests.some((r) => r.from === a.id && r.to === id)) return;
      set((s) => ({ followRequests: [...s.followRequests, { id: uid(), from: a.id, to: id, at: iso() }] }));
      notifyUser(id, { type: "request", text: `${a.name} asked to follow you`, link: "/notifications?tab=Requests" });
      return;
    }
    followNow(id, true);
  };
  const approveRequest = (rid: string) => {
    const a = me(); const r = get().followRequests.find((x) => x.id === rid); if (!a || !r || r.to !== a.id) return;
    set((s) => ({ followRequests: s.followRequests.filter((x) => x.id !== rid), followingBy: { ...s.followingBy, [r.from]: [...new Set([...(s.followingBy[r.from] ?? []), a.id])] }, followEvents: [...s.followEvents, { from: r.from, to: a.id, at: iso(), on: true }] }));
    notifyUser(r.from, { type: "follow", text: `${a.name} accepted your follow request`, link: `/u/${a.id}` });
  };

  const send: SocialState["send"] = (threadId, text, extra) => {
    const a = me(); const t = get().threads.find((x) => x.id === threadId); if (!a || !t) return "Conversation not found.";
    const body = text.trim().slice(0, 2000); if (!body && !extra?.image && !extra?.share) return "Write a message first.";
    const why = blockReason(get(), a.id); if (why) return why;
    if (!a.privacy.allowDMs) return "You've turned off direct messages in Settings → Privacy.";
    const others = (t.members ?? [t.withId]).filter((m) => m !== a.id);
    if (!t.group && others.some((o) => blockedEither(a.id, o))) return "You can't message this person.";
    if (body) { const hard = scanText(body).find((f) => f.level === "block"); if (hard) return "Not sent: " + hard.message; }
    const requestFor: string[] = [...(t.requestFor ?? [])];
    for (const o of others) {
      const r = acct(o); if (!r) continue;
      const pr = prefsOf(r); const theyFollowMe = followingOf(o).includes(a.id);
      if (!t.group && (pr.whoCanMessage === "nobody" || !r.privacy.allowDMs) && !theyFollowMe) return `${r.name} isn't accepting messages.`;
      if (!theyFollowMe && !t.messages.some((m) => m.fromId === o) && !requestFor.includes(o)) requestFor.push(o);  // goes to their message requests
    }
    const m: Msg = { id: uid(), from: "me", fromId: a.id, text: body, at: iso(), ...extra };
    set((s) => ({ threads: s.threads.map((x) => (x.id === threadId ? { ...x, messages: [...x.messages, m], requestFor, unreadBy: Object.fromEntries([...others.map((o) => [o, (x.unreadBy?.[o] ?? 0) + 1]), [a.id, 0]]) } : x)) }));
    others.forEach((o) => { if (acct(o) && !requestFor.includes(o)) notifyUser(o, { type: "share", text: extra?.share ? `${a.name} sent you “${extra.share.title}”` : `${a.name}: ${body.slice(0, 60)}`, link: `/messages?t=${threadId}` }); });
    return null;
  };

  return {
    ...SOCIAL_DEFAULTS,
    react,
    toggleLike: (id: string) => { if (!get().likedPosts.includes(id)) set((s) => ({ dislikes: s.dislikes.filter((x) => x !== id) })); react(id, get().likedPosts.includes(id) ? null : "like"); },
    toggleDislike(id: string) { const on = get().dislikes.includes(id); set((s) => ({ dislikes: on ? s.dislikes.filter((x) => x !== id) : [...s.dislikes, id] })); if (!on) { if (get().likedPosts.includes(id)) react(id, null); signal(id, "skip", 2); } },
    toggleSavePost: (id: string) => {
      const on = get().savedPosts.includes(id); const p = post(id);
      set((s) => ({ savedPosts: on ? s.savedPosts.filter((x) => x !== id) : [id, ...s.savedPosts], posts: s.posts.map((x) => (x.id === id ? { ...x, saves: Math.max(0, x.saves + (on ? -1 : 1)) } : x)) }));
      if (!on && p) { signal(id, "save"); const a = me(); if (a) notifyUser(p.userId, { type: "like", text: `${a.name} saved “${label(p)}”`, link: linkOf(p) }); }
    },
    addComment,
    likeComment(postId, cid) {
      const on = get().likedComments.includes(cid);
      set((s) => ({ likedComments: on ? s.likedComments.filter((x) => x !== cid) : [...s.likedComments, cid], posts: s.posts.map((p) => (p.id === postId ? { ...p, comments: p.comments.map((c) => (c.id === cid ? { ...c, likes: Math.max(0, (c.likes ?? 0) + (on ? -1 : 1)) } : c)) } : p)) }));
    },
    pinComment(postId, cid) {
      const a = me(); const p = post(postId); if (!a || !p || p.userId !== a.id) return;
      patchPost(postId, (x) => ({ ...x, comments: x.comments.map((c) => ({ ...c, pinned: c.id === cid ? !c.pinned : false })) }));
    },
    deleteComment(postId, cid) {
      const a = me(); const p = post(postId); const c = p?.comments.find((k) => k.id === cid); if (!a || !p || !c) return;
      if (c.userId !== a.id && p.userId !== a.id && a.role !== "admin") return;
      patchPost(postId, (x) => ({ ...x, comments: x.comments.filter((k) => k.id !== cid && k.parentId !== cid) }));
    },
    votePoll(postId, optionId) {
      const p = post(postId); if (!p?.poll || !me()) return;
      if (p.poll.endsAt && Date.parse(p.poll.endsAt) < Date.now()) return;
      const prev = get().pollVotes[postId];
      if (prev === optionId) return;
      patchPost(postId, (x) => ({ ...x, poll: { ...x.poll!, options: x.poll!.options.map((o) => ({ ...o, votes: Math.max(0, o.votes + (o.id === optionId ? 1 : 0) - (o.id === prev ? 1 : 0)) })) } }));
      set((s) => ({ pollVotes: { ...s.pollVotes, [postId]: optionId } }));
      if (!prev) signal(postId, "comment", 0.5);
    },
    publish,
    updatePost(id, patch) { const a = me(); const p = post(id); if (!a || !p || p.userId !== a.id) return; patchPost(id, (x) => ({ ...x, ...patch })); },
    deletePost,
    recordView(id, ms, fraction) {
      const p = post(id); if (!p || p.userId === get().session) return; // creators' own plays don't count
      patchPost(id, (x) => ({ ...x, views: (x.views ?? 0) + 1, watchMs: (x.watchMs ?? 0) + Math.max(0, Math.round(ms)), completions: (x.completions ?? 0) + (fraction >= 0.9 ? 1 : 0) }));
      if (p.userId !== get().session) signal(id, fraction < 0.15 && (p.kind === "short" || p.kind === "video") ? "skip" : "watch", Math.max(0.3, Math.min(1.5, fraction * 1.5)));
    },
    recordShare(id) { patchPost(id, (x) => ({ ...x, shares: (x.shares ?? 0) + 1 })); signal(id, "share"); const a = me(); const p = post(id); if (a && p) notifyUser(p.userId, { type: "share", text: `${a.name} shared “${label(p)}”`, link: linkOf(p) }); },
    setWatch(id, pos, dur) { const a = me(); if (!a || prefsOf(a).pauseHistory) return; set((s) => ({ watch: { ...s.watch, [id]: { pos, dur, at: iso() } } })); },
    removeWatch(id) { set((s) => { const w = { ...s.watch }; delete w[id]; return { watch: w }; }); },
    clearWatch() { set(() => ({ watch: {} })); },
    markSeen(ids) { if (!ids.length) return; set((s) => { const seen = { ...s.seen }; ids.forEach((i) => { seen[i] = (seen[i] ?? 0) + 1; }); const keys = Object.keys(seen); if (keys.length > 800) keys.slice(0, keys.length - 800).forEach((k) => delete seen[k]); return { seen }; }); },
    signal,
    learnTerms(terms, sig) { set((s) => ({ interests: learn(s.interests, terms.flatMap((t) => [`t:${t.toLowerCase()}`, `i:${t.toLowerCase()}`, `c:${t.toLowerCase()}`]), sig) })); },
    hideFromMe(kind, id) {
      const key = kind === "post" ? "posts" : kind === "user" ? "users" : "tags";
      set((s) => ({ notInterested: { ...s.notInterested, [key]: [...new Set([...s.notInterested[key], id])] } }));
      if (kind === "post") signal(id, "skip", 4);
    },
    undoHide(kind, id) { const key = kind === "post" ? "posts" : kind === "user" ? "users" : "tags"; set((s) => ({ notInterested: { ...s.notInterested, [key]: s.notInterested[key].filter((x) => x !== id) } })); },
    resetInterests() { set(() => ({ interests: {}, seen: {}, notInterested: { posts: [], users: [], tags: [] } })); },

    createCollection(name, isPublic = false) { const id = uid(); set((s) => ({ collections: [...s.collections, { id, name: name.trim().slice(0, 40) || "Collection", isPublic, items: [] }] })); return id; },
    renameCollection(id, name, isPublic) { set((s) => ({ collections: s.collections.map((c) => (c.id === id ? { ...c, name: name.trim().slice(0, 40) || c.name, isPublic } : c)) })); },
    deleteCollection(id) { set((s) => ({ collections: s.collections.filter((c) => c.id !== id) })); },
    toggleInCollection(cid, item) {
      set((s) => ({ collections: s.collections.map((c) => (c.id !== cid ? c : { ...c, items: c.items.some((i) => i.id === item.id && i.kind === item.kind) ? c.items.filter((i) => !(i.id === item.id && i.kind === item.kind)) : [item, ...c.items] })) }));
    },

    addStory(s) {
      const a = me(); if (!a) return "Sign in first.";
      const why = blockReason(get(), a.id); if (why) return why;
      const flags = scanText([s.caption, s.poll?.q, s.poll?.a, s.poll?.b].filter(Boolean).join(" "));
      const hard = flags.find((f) => f.level === "block"); if (hard) return "Not posted: " + hard.message;
      const st: Story = { ...s, caption: s.caption.slice(0, 200), id: uid(), userId: a.id, userName: a.name, userEmoji: a.emoji, at: iso(), views: [], reactions: [], audience: isMinor(a) ? "followers" : s.audience };
      const keep = (x: Story) => storyLive(x) || prefsOf(acct(x.userId)).archiveStories; // expired stories stay only in their owner's archive
      const dropped = get().stories.filter((x) => !keep(x));
      dropped.forEach((x) => x.media && deleteMedia(x.media.id));
      set((S) => ({ stories: [st, ...S.stories.filter(keep)].slice(0, 300) }));
      s.mentions.forEach((m) => notifyUser(m.id, { type: "mention", text: `${a.name} mentioned you in their story`, link: `/posts?story=${a.id}` }));
      return null;
    },
    viewStory(id) { const a = me(); if (!a) return; set((s) => ({ stories: s.stories.map((x) => (x.id === id && x.userId !== a.id && !x.views.includes(a.id) ? { ...x, views: [...x.views, a.id] } : x)) })); },
    reactStory(id, emoji) {
      const a = me(); const st = get().stories.find((x) => x.id === id); if (!a || !st) return;
      set((s) => ({ stories: s.stories.map((x) => (x.id === id ? { ...x, reactions: [...x.reactions.filter((r) => r.userId !== a.id), { userId: a.id, emoji }] } : x)) }));
      notifyUser(st.userId, { type: "story", text: `${a.name} reacted ${emoji} to your story`, link: `/posts?story=${st.userId}` });
    },
    replyStory(id, text) {
      const st = get().stories.find((x) => x.id === id); if (!st) return "Story not found.";
      const c = acct(st.userId) ? { id: st.userId, name: st.userName, emoji: st.userEmoji } : CREATORS.find((x) => x.id === st.userId);
      if (!c) return "Can't reply to this story.";
      const t = get().openThread(c);
      return get().send(t, text, { share: { kind: "story", id: st.id, title: st.caption ? `Story: ${st.caption.slice(0, 40)}` : `${st.userName}'s story`, emoji: "📸" } });
    },
    voteStory(id, side) {
      if (get().storyVotes[id]) return;
      set((s) => ({ storyVotes: { ...s.storyVotes, [id]: side }, stories: s.stories.map((x) => (x.id === id && x.poll ? { ...x, poll: { ...x.poll, votes: { ...x.poll.votes, [side]: x.poll.votes[side] + 1 } } } : x)) }));
    },
    deleteStory(id) { const a = me(); const st = get().stories.find((x) => x.id === id); if (!a || !st || (st.userId !== a.id && a.role !== "admin")) return; if (st.media) deleteMedia(st.media.id); set((s) => ({ stories: s.stories.filter((x) => x.id !== id) })); },

    joinCommunity(id) {
      const a = me(); if (!a) return;
      set((s) => ({ communityMembers: { ...s.communityMembers, [id]: [...new Set([...(s.communityMembers[id] ?? []), a.id])] }, interests: learn(s.interests, [`g:${id}`, ...(communityById(id)?.tags ?? []).map((t) => `t:${t}`)], "join") }));
    },
    leaveCommunity(id) { const a = me(); if (!a) return; set((s) => ({ communityMembers: { ...s.communityMembers, [id]: (s.communityMembers[id] ?? []).filter((x) => x !== a.id) } })); },
    createCommunity(c) {
      const a = me(); if (!a) return "Sign in first.";
      const why = blockReason(get(), a.id); if (why) return why;
      if (c.name.trim().length < 3) return "Give the community a name (3+ characters).";
      if ([...COMMUNITIES, ...get().communities].some((x) => x.name.toLowerCase() === c.name.trim().toLowerCase())) return "A community with that name already exists.";
      const hard = scanText(c.name + " " + c.description + " " + c.guidelines.join(" ")).find((f) => f.level === "block"); if (hard) return "Not created: " + hard.message;
      if (get().communities.filter((x) => x.ownerId === a.id).length >= 5) return "You can run up to 5 communities.";
      const id = "g-" + uid();
      set((s) => ({ communities: [...s.communities, { ...c, name: c.name.trim().slice(0, 40), description: c.description.slice(0, 280), id, hue: (c.emoji.codePointAt(0) ?? 30) % 360, ownerId: a.id, moderators: [a.id], createdAt: iso(), custom: true }], communityMembers: { ...s.communityMembers, [id]: [a.id] } }));
      return null;
    },
    removeFromCommunity(postId) {
      const a = me(); const p = post(postId); const c = p?.communityId ? communityById(p.communityId) : undefined; if (!a || !p || !c) return;
      if (!c.moderators.includes(a.id) && c.ownerId !== a.id && a.role !== "admin") return;
      patchPost(postId, (x) => ({ ...x, communityId: undefined }));
      notifyUser(p.userId, { type: "community", text: `A moderator removed your post from ${c.name} (it's still on your profile).`, link: `/c/${c.id}` });
    },

    toggleFollow,
    approveRequest,
    declineRequest(rid) { const a = me(); set((s) => ({ followRequests: s.followRequests.filter((x) => !(x.id === rid && x.to === a?.id)) })); },
    cancelRequest(to) { const a = me(); set((s) => ({ followRequests: s.followRequests.filter((x) => !(x.from === a?.id && x.to === to)) })); },
    removeFollower(id) { const a = me(); if (!a) return; set((s) => ({ followingBy: { ...s.followingBy, [id]: (s.followingBy[id] ?? []).filter((x) => x !== a.id) } })); },
    block(id) {
      const a = me(); if (!a || id === a.id) return;
      set((s) => ({ blocks: { ...s.blocks, [a.id]: [...new Set([...(s.blocks[a.id] ?? []), id])] }, following: s.following.filter((x) => x !== id), followingBy: { ...s.followingBy, [id]: (s.followingBy[id] ?? []).filter((x) => x !== a.id) }, followRequests: s.followRequests.filter((r) => !((r.from === id && r.to === a.id) || (r.from === a.id && r.to === id))) }));
    },
    unblock(id) { const a = me(); if (!a) return; set((s) => ({ blocks: { ...s.blocks, [a.id]: (s.blocks[a.id] ?? []).filter((x) => x !== id) } })); },
    mute(id) { const a = me(); if (!a) return; set((s) => ({ mutes: { ...s.mutes, [a.id]: [...new Set([...(s.mutes[a.id] ?? []), id])] } })); },
    unmute(id) { const a = me(); if (!a) return; set((s) => ({ mutes: { ...s.mutes, [a.id]: (s.mutes[a.id] ?? []).filter((x) => x !== id) } })); },
    restrict(id) { const a = me(); if (!a) return; set((s) => ({ restricted: { ...s.restricted, [a.id]: [...new Set([...(s.restricted[a.id] ?? []), id])] } })); },
    unrestrict(id) { const a = me(); if (!a) return; set((s) => ({ restricted: { ...s.restricted, [a.id]: (s.restricted[a.id] ?? []).filter((x) => x !== id) } })); },

    saveDraft(d) { set((s) => ({ drafts: [{ ...d, at: iso() }, ...s.drafts.filter((x) => x.id !== d.id)].slice(0, 30) })); },
    deleteDraft(id) { const d = get().drafts.find((x) => x.id === id); const media = (d?.data.mediaIds as string[] | undefined) ?? []; if (!get().posts.some((p) => media.includes(p.media?.id ?? ""))) media.forEach((m) => deleteMedia(m)); set((s) => ({ drafts: s.drafts.filter((x) => x.id !== id) })); },
    visitProfile(id) { if (id === get().session) return; set((s) => ({ profileVisits: { ...s.profileVisits, [id]: (s.profileVisits[id] ?? 0) + 1 } })); },
    setFeedMode(m) { set(() => ({ feedMode: m })); },
    setSocial(p) { const a = me(); if (!a) return; const next = { ...prefsOf(a), ...p }; if (isMinor(a) && next.whoCanMessage === "everyone") next.whoCanMessage = "followers"; get().updateAccount({ social: next }); },

    openThread(c) {
      const a = me(); const mine = a?.id ?? "";
      const ex = get().threads.find((t) => !t.group && (t.members ? t.members.includes(mine) && t.members.includes(c.id) : t.withId === c.id));
      if (ex) return ex.id;
      const t: Thread = { id: uid(), withId: c.id, withName: c.name, emoji: c.emoji, messages: [], unread: 0, members: [mine, c.id], owner: mine };
      set((s) => ({ threads: [t, ...s.threads] })); return t.id;
    },
    send,
    createGroup(name, members) {
      const a = me(); if (!a) return "";
      const t: Thread = { id: uid(), withId: members[0]?.id ?? "", withName: name.trim().slice(0, 40) || members.map((m) => m.name.split(" ")[0]).join(", "), emoji: "👥", messages: [], unread: 0, members: [a.id, ...members.map((m) => m.id)], group: name.trim().slice(0, 40) || "Group", owner: a.id };
      set((s) => ({ threads: [t, ...s.threads] }));
      members.forEach((m) => notifyUser(m.id, { type: "share", text: `${a.name} added you to the group “${t.withName}”`, link: `/messages?t=${t.id}` }));
      return t.id;
    },
    acceptThread(id) { const a = me(); set((s) => ({ threads: s.threads.map((t) => (t.id === id ? { ...t, requestFor: (t.requestFor ?? []).filter((x) => x !== a?.id) } : t)) })); },
    leaveThread(id) {
      const a = me(); if (!a) return;
      set((s) => ({ threads: s.threads.flatMap((t) => { if (t.id !== id) return [t]; const left = (t.members ?? []).filter((m) => m !== a.id); return left.some((m) => s.accounts.some((x) => x.id === m)) ? [{ ...t, members: left }] : []; }) }));
    },
    readThread(id) { const a = me(); set((s) => ({ threads: s.threads.map((t) => (t.id === id ? { ...t, unread: 0, unreadBy: { ...(t.unreadBy ?? {}), [a?.id ?? ""]: 0 } } : t)) })); },
  } satisfies Partial<State>;
}

/** Ingredient ids for "Remix in the Food Combiner". */
export const ingIdOf = (name: string) => INGREDIENTS.find((i) => i.name.toLowerCase() === name.toLowerCase())?.id;

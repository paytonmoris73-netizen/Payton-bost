/* Crunch Social: pure rules (no React, no browser APIs) so the same code can run in a server function later.
   Ranking, trending, visibility and parsing all live here and are covered by tests/social-core.test.ts. */
import type { Post, Recipe, SocialKind, Story } from "../types";

export const HOUR = 36e5, DAY = 24 * HOUR;

/** Older posts have no `kind`: a video was a Bite (Short), everything else a post. */
export const kindOf = (p: Pick<Post, "kind" | "media">): SocialKind => p.kind ?? (p.media?.kind === "video" ? "short" : "post");
/** Everything that was a Bite before stays in the Shorts feed; new posts and long videos have their own homes. */
export const inShorts = (p: Pick<Post, "kind">) => !p.kind || p.kind === "short";

const REL = /^(\d+)\s*(m|h|d|w)$/;
/** Milliseconds since epoch. Older posts only carry a relative label ("5h"), read relative to `now`. */
export function postTime(p: Pick<Post, "at" | "createdAt">, now = Date.now()): number {
  if (p.at) { const t = Date.parse(p.at); if (!Number.isNaN(t)) return t; }
  const m = REL.exec(p.createdAt?.trim() ?? "");
  if (!m) return now;
  const n = Number(m[1]); return now - n * ({ m: 6e4, h: HOUR, d: DAY, w: 7 * DAY } as const)[m[2] as "m" | "h" | "d" | "w"];
}

export function timeAgo(t: number, now = Date.now()): string {
  const s = Math.max(0, (now - t) / 1000);
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d`;
  return new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric", ...(now - t > 300 * DAY ? { year: "numeric" } : {}) });
}

/** "just now", "5m ago", "Mar 4" */
export function ago(t: number, now = Date.now()): string { const s = timeAgo(t, now); return s === "now" ? "just now" : /\d[mhd]$/.test(s) ? s + " ago" : s; }

export function fmtCount(n: number): string {
  if (n < 1000) return String(Math.max(0, Math.round(n)));
  if (n < 1e6) return (n / 1000).toFixed(n < 1e4 ? 1 : 0).replace(/\.0$/, "") + "k";
  return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
}
export function fmtDuration(sec: number): string {
  sec = Math.max(0, Math.round(sec || 0));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

export const MAX_TAGS = 12, MAX_MENTIONS = 10;
export function parseHashtags(text: string): string[] {
  return [...new Set([...text.matchAll(/#([\p{L}\p{N}_]{2,30})/gu)].map((m) => m[1].toLowerCase()))];
}
export function parseMentions(text: string): string[] {
  return [...new Set([...text.matchAll(/(?:^|[^\w])@([a-z0-9_.]{2,30})/gi)].map((m) => m[1].toLowerCase()))];
}
/** Splits text into plain, #tag and @mention parts for rendering links. */
export function tokenize(text: string): { t: "text" | "tag" | "mention"; v: string }[] {
  const out: { t: "text" | "tag" | "mention"; v: string }[] = [];
  const re = /(#[\p{L}\p{N}_]{2,30}|@[a-z0-9_.]{2,30})/giu; let last = 0;
  for (const m of text.matchAll(re)) {
    const i = m.index ?? 0;
    if (m[0][0] === "@" && i > 0 && /\w/.test(text[i - 1])) continue; // e-mail address, not a mention
    if (i > last) out.push({ t: "text", v: text.slice(last, i) });
    out.push({ t: m[0][0] === "#" ? "tag" : "mention", v: m[0].slice(1) }); last = i + m[0].length;
  }
  if (last < text.length) out.push({ t: "text", v: text.slice(last) });
  return out;
}

/* ---------- engagement ---------- */
export const visibleComments = (p: Pick<Post, "comments">) => p.comments.filter((c) => !c.hidden);
/** Real interactions only: reactions, comments, saves, shares, reposts and tracked views. */
export function engagement(p: Post): number {
  return p.likes + 2 * visibleComments(p).length + 3 * p.saves + 3 * (p.shares ?? 0) + 2 * p.reposts + (p.views ?? 0) / 10 + (p.completions ?? 0) / 2;
}
/** Engagement per hour with a gravity term, so fresh activity beats old totals. */
export function trendScore(p: Post, now = Date.now()): number {
  const ageH = Math.max(0, (now - postTime(p, now)) / HOUR);
  return engagement(p) / Math.pow(ageH + 2, 1.3);
}

/* ---------- interests (recommendation signals) ---------- */
export type Signal = "view" | "watch" | "like" | "comment" | "save" | "share" | "follow" | "search" | "join" | "skip";
export const SIGNAL_WEIGHT: Record<Signal, number> = { view: 0.3, watch: 1, like: 2, comment: 2.5, save: 3, share: 3, follow: 4, search: 1.5, join: 2, skip: -0.6 };

/** Interest keys a post carries: its creator, kind, hashtags, ingredients, category and its recipe's cuisine/meal. */
export function featuresOf(p: Post, recipe?: Pick<Recipe, "cuisine" | "meal" | "categories">): string[] {
  const f = [`u:${p.userId}`, `k:${kindOf(p)}`];
  (p.hashtags ?? []).forEach((h) => f.push(`t:${h.toLowerCase()}`));
  p.ingredients.forEach((i) => f.push(`i:${i.toLowerCase()}`));
  if (p.category) f.push(`c:${p.category.toLowerCase()}`);
  if (p.communityId) f.push(`g:${p.communityId}`);
  if (recipe) { f.push(`c:${recipe.cuisine.toLowerCase()}`, `c:${recipe.meal.toLowerCase()}`); recipe.categories.forEach((c) => f.push(`c:${c.toLowerCase()}`)); }
  return f;
}
/** Adds a signal's weight to each feature, with gentle decay of everything else so tastes can change. */
export function learn(interests: Record<string, number>, features: string[], signal: Signal, scale = 1): Record<string, number> {
  const w = SIGNAL_WEIGHT[signal] * scale; const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(interests)) { const d = v * 0.995; if (Math.abs(d) > 0.05) out[k] = d; }
  for (const k of features) out[k] = Math.max(-10, Math.min(60, (out[k] ?? 0) + w));
  const keys = Object.keys(out);
  if (keys.length > 400) keys.sort((a, b) => Math.abs(out[a]) - Math.abs(out[b])).slice(0, keys.length - 400).forEach((k) => delete out[k]);
  return out;
}

export interface RankCtx {
  now: number; meId: string; interests: Record<string, number>; following: Set<string>; seen: Record<string, number>;
  notInterested: { posts: string[]; users: string[]; tags: string[] }; recipeOf?: (id?: string) => Pick<Recipe, "cuisine" | "meal" | "categories"> | undefined;
}
/** Score for one post for one person. Exported for tests. */
export function scorePost(p: Post, c: RankCtx): number {
  const feats = featuresOf(p, c.recipeOf?.(p.recipeId));
  const aff = feats.reduce((s, f) => s + (c.interests[f] ?? 0), 0);
  const ageH = Math.max(0, (c.now - postTime(p, c.now)) / HOUR);
  const tagPenalty = (p.hashtags ?? []).some((t) => c.notInterested.tags.includes(t)) ? 3 : 0;
  return 1.1 * Math.log1p(engagement(p)) + 3 * Math.tanh(aff / 12) + (c.following.has(p.userId) ? 1.4 : 0)
    + 2.4 * Math.exp(-ageH / 48) - 1.1 * Math.min(4, c.seen[p.id] ?? 0) - tagPenalty;
}
/** Personalised order with variety: no creator more than twice in any 6, and no three of one format in a row. */
export function rankFeed(posts: Post[], c: RankCtx, limit = Infinity): Post[] {
  const pool = posts.filter((p) => !c.notInterested.posts.includes(p.id) && !c.notInterested.users.includes(p.userId))
    .map((p) => ({ p, s: scorePost(p, c) }));
  const out: Post[] = [];
  while (pool.length && out.length < limit) {
    let bi = 0, bs = -Infinity;
    const recent = out.slice(-5); const k1 = out.at(-1) && kindOf(out.at(-1)!), k2 = out.at(-2) && kindOf(out.at(-2)!);
    pool.forEach(({ p, s }, i) => {
      const same = recent.filter((x) => x.userId === p.userId).length;
      const adj = s - (same >= 2 ? 50 : same * 1.6) - (k1 && k1 === k2 && kindOf(p) === k1 ? 1.2 : 0);
      if (adj > bs) { bs = adj; bi = i; }
    });
    out.push(pool.splice(bi, 1)[0].p);
  }
  return out;
}
/** Newest first (the Following tab when "Latest" is chosen). */
export const chronological = (posts: Post[], now = Date.now()) => [...posts].sort((a, b) => postTime(b, now) - postTime(a, now));

/* ---------- trending ---------- */
export function trending(posts: Post[], now = Date.now(), windowDays = 14): Post[] {
  return posts.filter((p) => now - postTime(p, now) <= windowDays * DAY && engagement(p) > 0).sort((a, b) => trendScore(b, now) - trendScore(a, now));
}
/** Tags (or ingredients) ranked by the freshness-weighted engagement of the posts that use them. */
export function trendingTerms(posts: Post[], pick: (p: Post) => string[], now = Date.now()): { term: string; score: number; posts: number }[] {
  const m = new Map<string, { score: number; posts: number }>();
  for (const p of posts) {
    const w = (1 + engagement(p) / 25) * Math.exp(-Math.max(0, now - postTime(p, now)) / (3 * DAY));
    for (const t of new Set(pick(p).map((x) => x.toLowerCase()))) { const e = m.get(t) ?? { score: 0, posts: 0 }; e.score += w; e.posts += 1; m.set(t, e); }
  }
  return [...m.entries()].map(([term, v]) => ({ term, ...v })).sort((a, b) => b.score - a.score);
}
/** Ingredients used noticeably more in the last 3 days than in the 11 days before. */
export function emerging(posts: Post[], now = Date.now()): { term: string; recent: number; before: number }[] {
  const recent = new Map<string, number>(), before = new Map<string, number>();
  for (const p of posts) {
    const age = now - postTime(p, now); if (age > 14 * DAY) continue;
    const m = age <= 3 * DAY ? recent : before;
    for (const i of new Set(p.ingredients.map((x) => x.toLowerCase()))) m.set(i, (m.get(i) ?? 0) + 1);
  }
  return [...recent.entries()].filter(([t, n]) => n >= 2 && n > 1.5 * (before.get(t) ?? 0) * (3 / 11) + 0.5)
    .map(([term, n]) => ({ term, recent: n, before: before.get(term) ?? 0 })).sort((a, b) => b.recent - a.recent);
}

/* ---------- visibility ---------- */
export interface Viewer { id: string; age: number; following: string[]; blocked: string[]; blockedBy: string[]; muted: string[]; admin?: boolean; /** Private accounts: only followers see their content. */ privateIds?: string[] }
export function canSee(p: Post, v: Viewer, opts: { includeMuted?: boolean } = {}): boolean {
  if (p.userId === v.id) return true;
  if (p.hidden && !v.admin) return false;
  if (v.blocked.includes(p.userId) || v.blockedBy.includes(p.userId)) return false;
  if (!opts.includeMuted && v.muted.includes(p.userId)) return false;
  if (p.visibility === "private") return false;
  if (v.privateIds?.includes(p.userId) && !v.following.includes(p.userId)) return false;
  if (p.visibility === "followers" && !v.following.includes(p.userId)) return false;
  if (p.audience === "adults" && v.age < 18) return false;
  return true;
}
export const storyLive = (s: Pick<Story, "at">, now = Date.now()) => now - Date.parse(s.at) < DAY;

/* ---------- discovery buckets ---------- */
type R = Pick<Recipe, "prepMin" | "cookMin" | "meal" | "categories" | "difficulty" | "nutrition"> | undefined;
const has = (p: Post, words: string[]) => { const t = [...(p.hashtags ?? []), ...(p.tags ?? []), p.category ?? "", p.text].join(" ").toLowerCase(); return words.some((w) => t.includes(w)); };
export const SHORT_CATS: { id: string; label: string; emoji: string; test: (p: Post, r: R) => boolean }[] = [
  { id: "quick", label: "Quick Meals", emoji: "⚡", test: (p, r) => (!!r && r.prepMin + r.cookMin <= 25) || has(p, ["quick", "15 min", "20 min", "fast", "weeknight"]) },
  { id: "dessert", label: "Desserts", emoji: "🍰", test: (p, r) => r?.meal === "Dessert" || !!r?.categories.includes("Desserts") || has(p, ["dessert", "cake", "cookie", "sweet", "chocolate"]) },
  { id: "protein", label: "High-Protein", emoji: "💪", test: (p, r) => (r?.nutrition.protein ?? 0) >= 25 || has(p, ["protein", "chicken", "salmon", "egg"]) },
  { id: "breakfast", label: "Breakfast", emoji: "🥞", test: (p, r) => r?.meal === "Breakfast" || has(p, ["breakfast", "brunch", "pancake", "oats"]) },
  { id: "dinner", label: "Dinner", emoji: "🍽️", test: (p, r) => r?.meal === "Dinner" || has(p, ["dinner", "supper"]) },
  { id: "snacks", label: "Snacks", emoji: "🥨", test: (p) => has(p, ["snack", "dip", "bite-size", "party"]) },
  { id: "baking", label: "Baking", emoji: "🥖", test: (p, r) => !!r?.categories.includes("Baking") || has(p, ["bake", "baking", "bread", "pastry", "dough"]) },
  { id: "experiments", label: "Food Experiments", emoji: "🧪", test: (p) => !!p.comboIngredients?.length || has(p, ["experiment", "combo", "tried", "unexpected", "weird"]) },
  { id: "hacks", label: "Cooking Hacks", emoji: "💡", test: (p) => p.postType === "tip" || has(p, ["hack", "tip", "trick", "secret"]) },
  { id: "easy", label: "Easy Recipes", emoji: "👌", test: (p, r) => r?.difficulty === "Easy" || has(p, ["easy", "simple", "beginner", "3-ingredient"]) },
];
export const VIDEO_CATEGORIES = ["Cooking tutorial", "Recipe walkthrough", "Food review", "Food documentary", "Food experiment", "Creator series", "Cooking tips", "Baking", "Healthy eating", "International cuisine"] as const;
export const POST_CATEGORIES = ["Home cooking", "Baking", "Desserts", "Healthy", "Quick meals", "Restaurant-inspired", "Food review", "Food combination", "Cooking tips", "Discussion"] as const;

/* ---------- spam / upload rules ---------- */
export function spamCheck(text: string, mine: Pick<Post, "text" | "at" | "createdAt">[], now = Date.now()): string | null {
  const recent = mine.filter((p) => now - postTime(p, now) < 10 * 60e3);
  if (recent.length >= 6) return "You're posting very quickly. Take a short break and try again in a few minutes.";
  const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
  if (text.trim().length >= 12 && mine.some((p) => now - postTime(p, now) < DAY && norm(p.text) === norm(text))) return "You already posted this. Duplicate posts aren't allowed.";
  if ((text.match(/https?:\/\//g) ?? []).length > 2) return "Too many links. Posts with lots of links look like spam.";
  if (parseHashtags(text).length > MAX_TAGS) return `Use up to ${MAX_TAGS} hashtags.`;
  if (parseMentions(text).length > MAX_MENTIONS) return `Mention up to ${MAX_MENTIONS} people.`;
  if (/(.)\1{14,}/.test(text)) return "That looks like spam (lots of repeated characters).";
  return null;
}
export function commentSpam(text: string, recentByMe: { text: string; at?: string }[], now = Date.now()): string | null {
  const last = recentByMe.filter((c) => c.at && now - Date.parse(c.at) < 30e3);
  if (last.length >= 5) return "Slow down a little: you've commented a lot in the last 30 seconds.";
  if (recentByMe.some((c) => c.at && now - Date.parse(c.at) < 5 * 60e3 && c.text.trim().toLowerCase() === text.trim().toLowerCase())) return "You just posted that comment.";
  if ((text.match(/https?:\/\//g) ?? []).length > 1) return "Comments can include one link at most.";
  return null;
}

/** SRT -> WebVTT (people often have .srt subtitle files). */
export function srtToVtt(srt: string): string {
  if (/^WEBVTT/.test(srt.trim())) return srt;
  return "WEBVTT\n\n" + srt.replace(/\r/g, "").replace(/(\d\d:\d\d:\d\d),(\d\d\d)/g, "$1.$2").replace(/^\d+\n(?=\d\d:)/gm, "");
}
/** "0:00 Intro" lines from a description -> chapters (YouTube-style). Needs at least two, starting at 0:00. */
export function parseChapters(text: string): { t: number; label: string }[] {
  const out = [...text.matchAll(/^\s*((?:\d{1,2}:)?\d{1,2}:\d{2})\s+[-–—]?\s*(.{1,60})$/gm)].map((m) => {
    const parts = m[1].split(":").map(Number); const t = parts.reduce((a, b) => a * 60 + b, 0);
    return { t, label: m[2].trim() };
  }).sort((a, b) => a.t - b.t);
  return out.length >= 2 && out[0].t === 0 ? out : [];
}

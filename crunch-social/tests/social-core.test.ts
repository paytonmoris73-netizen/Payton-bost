import assert from "node:assert/strict";
import { canSee, chronological, emerging, kindOf, learn, parseChapters, parseHashtags, parseMentions, postTime, rankFeed, spamCheck, srtToVtt, storyLive, tokenize, trending, type RankCtx, type Viewer } from "../src/social/core";
import type { Post } from "../src/types";

let n = 0; const t = (name: string, f: () => void) => { f(); n++; console.log("ok -", name); };
const NOW = Date.parse("2026-11-30T12:00:00Z"); const H = 36e5;
const post = (o: Partial<Post> = {}): Post => ({ id: Math.random().toString(36).slice(2), userId: "u1", userName: "A", userEmoji: "🍳", text: "hello", emoji: "🍳", hue: 1, ingredients: [], likes: 0, comments: [], saves: 0, reposts: 0, createdAt: "1h", at: new Date(NOW - H).toISOString(), ...o });
const ctx = (o: Partial<RankCtx> = {}): RankCtx => ({ now: NOW, meId: "me", interests: {}, following: new Set(), seen: {}, notInterested: { posts: [], users: [], tags: [] }, ...o });
const viewer = (o: Partial<Viewer> = {}): Viewer => ({ id: "me", age: 30, following: [], blocked: [], blockedBy: [], muted: [], ...o });

t("legacy posts: video media is a Short, the rest are posts", () => { assert.equal(kindOf(post({ media: { kind: "video", id: "x" } })), "short"); assert.equal(kindOf(post()), "post"); assert.equal(kindOf(post({ kind: "video" })), "video"); });
t("relative seed times resolve against now", () => assert.equal(postTime(post({ at: undefined, createdAt: "5h" }), NOW), NOW - 5 * H));
t("hashtags and mentions parse; e-mails are not mentions", () => {
  assert.deepEqual(parseHashtags("Great #Pasta night #pasta #quick"), ["pasta", "quick"]);
  assert.deepEqual(parseMentions("thanks @kenji_cooks and me@mail.com"), ["kenji_cooks"]);
  assert.deepEqual(tokenize("hi @bob #x1").map((x) => x.t), ["text", "mention", "text", "tag"]);
});
t("ranking prefers what you're interested in", () => {
  const a = post({ id: "a", userId: "c1", hashtags: ["dessert"] }), b = post({ id: "b", userId: "c2", hashtags: ["bbq"] });
  const out = rankFeed([a, b], ctx({ interests: learn(learn({}, ["t:bbq"], "save"), ["t:bbq"], "like") }));
  assert.equal(out[0].id, "b");
});
t("not interested removes posts and creators", () => {
  const out = rankFeed([post({ id: "a" }), post({ id: "b", userId: "x" }), post({ id: "c" })], ctx({ notInterested: { posts: ["a"], users: ["x"], tags: [] } }));
  assert.deepEqual(out.map((p) => p.id), ["c"]);
});
t("variety: no creator more than twice in a row of six", () => {
  const many = [...Array(8)].map((_, i) => post({ id: "a" + i, userId: "star", likes: 500 })).concat([...Array(4)].map((_, i) => post({ id: "b" + i, userId: "u" + i })));
  const out = rankFeed(many, ctx()); const first6 = out.slice(0, 6);
  assert.ok(first6.filter((p) => p.userId === "star").length <= 2, first6.map((p) => p.userId).join(","));
});
t("already-seen posts sink", () => { const out = rankFeed([post({ id: "a" }), post({ id: "b" })], ctx({ seen: { a: 4 } })); assert.equal(out[0].id, "b"); });
t("chronological is newest first", () => assert.deepEqual(chronological([post({ id: "old", at: new Date(NOW - 9 * H).toISOString() }), post({ id: "new" })], NOW).map((p) => p.id), ["new", "old"]));
t("trending needs real engagement and favours fresh activity", () => {
  const fresh = post({ id: "fresh", likes: 20 }), old = post({ id: "old", likes: 60, at: new Date(NOW - 6 * 24 * H).toISOString() }), none = post({ id: "none" });
  assert.deepEqual(trending([old, none, fresh], NOW).map((p) => p.id), ["fresh", "old"]);
});
t("emerging finds rising ingredients", () => {
  const recent = [1, 2, 3].map(() => post({ ingredients: ["Miso"] }));
  assert.equal(emerging(recent, NOW)[0]?.term, "miso");
});
t("visibility: private, followers-only, blocks, mutes, adults-only, private accounts", () => {
  assert.equal(canSee(post({ visibility: "private" }), viewer()), false);
  assert.equal(canSee(post({ visibility: "followers" }), viewer()), false);
  assert.equal(canSee(post({ visibility: "followers" }), viewer({ following: ["u1"] })), true);
  assert.equal(canSee(post(), viewer({ blockedBy: ["u1"] })), false);
  assert.equal(canSee(post(), viewer({ muted: ["u1"] })), false);
  assert.equal(canSee(post(), viewer({ muted: ["u1"] }), { includeMuted: true }), true);
  assert.equal(canSee(post({ audience: "adults" }), viewer({ age: 15 })), false);
  assert.equal(canSee(post(), viewer({ privateIds: ["u1"] })), false);
  assert.equal(canSee(post(), viewer({ privateIds: ["u1"], following: ["u1"] })), true);
  assert.equal(canSee(post({ userId: "me", visibility: "private", hidden: true }), viewer()), true);
});
t("spam: floods, duplicates, link farms and tag stuffing are refused", () => {
  const mine = [...Array(6)].map(() => ({ text: "x", at: new Date(NOW - 60e3).toISOString(), createdAt: "now" }));
  assert.ok(spamCheck("new post", mine, NOW));
  assert.ok(spamCheck("Exactly the same text here", [{ text: "exactly the same   text here", at: new Date(NOW - H).toISOString(), createdAt: "1h" }], NOW));
  assert.ok(spamCheck("a http://a.co http://b.co http://c.co", [], NOW));
  assert.ok(spamCheck([...Array(13)].map((_, i) => "#t" + i).join(" "), [], NOW));
  assert.equal(spamCheck("A perfectly normal post #pasta", [], NOW), null);
});
t("stories expire after 24 hours", () => { assert.ok(storyLive({ at: new Date(NOW - 23 * H).toISOString() }, NOW)); assert.ok(!storyLive({ at: new Date(NOW - 25 * H).toISOString() }, NOW)); });
t("chapters parse from a description; captions convert from SRT", () => {
  assert.deepEqual(parseChapters("Intro text\n0:00 Intro\n1:30 Sauce\n12:05 Plate"), [{ t: 0, label: "Intro" }, { t: 90, label: "Sauce" }, { t: 725, label: "Plate" }]);
  assert.deepEqual(parseChapters("2:00 Only one"), []);
  assert.ok(srtToVtt("1\n00:00:01,000 --> 00:00:02,000\nHi").startsWith("WEBVTT") && srtToVtt("1\n00:00:01,000 --> 00:00:02,000\nHi").includes("00:00:01.000"));
});
console.log(`\n${n} social core tests passed`);

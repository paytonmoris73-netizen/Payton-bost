import { useState } from "react";
import Icon from "../components/Icon";
import { COMM_CHALLENGES, GROUPS, PEOPLE, challengeProgress, personById, samplePosts, type Person } from "../community";
import { fmtDay, pointsFor, useToday } from "../lib";
import { useApp } from "../store";
import type { Post } from "../types";

type View = "feed" | "friends" | "groups" | "challenges";
const VIEWS: { id: View; label: string }[] = [
  { id: "feed", label: "Feed" },
  { id: "friends", label: "Friends" },
  { id: "groups", label: "Groups" },
  { id: "challenges", label: "Challenges" },
];

export default function Community() {
  const [view, setView] = useState<View>("feed");
  return (
    <div className="animate-fade-up pt-safe space-y-5 px-6">
      <h1 className="display text-[40px]">Community</h1>
      <p className="rounded-xl bg-white/[0.04] p-3 text-xs text-white/55">
        Preview: the people, posts and groups here are sample profiles that ship with the app. Your own posts, likes and choices stay on this device. Real friends
        and shared groups need accounts, which Lunor doesn't have yet.
      </p>
      <div className="no-scrollbar -mx-6 flex gap-1.5 overflow-x-auto px-6">
        {VIEWS.map((v) => (
          <button key={v.id} onClick={() => setView(v.id)} aria-pressed={view === v.id} className={`chip shrink-0 ${view === v.id ? "bg-luna text-black" : "bg-ink-2 text-white/60"}`}>
            {v.label}
          </button>
        ))}
      </div>
      {view === "feed" && <Feed goFriends={() => setView("friends")} />}
      {view === "friends" && <Friends />}
      {view === "groups" && <Groups />}
      {view === "challenges" && <Challenges />}
    </div>
  );
}

function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full border border-white/15 font-serif text-luna-light" style={{ width: size, height: size, fontSize: size * 0.45 }}>
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

/* ---------- feed ---------- */

function Feed({ goFriends }: { goFriends: () => void }) {
  const today = useToday();
  const { friends, myPosts, name } = useApp();
  const posts = [...samplePosts(today).filter((p) => friends.includes(p.author)), ...myPosts].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-3">
      {posts.length === 0 ? (
        <div className="card space-y-3 p-5 text-sm text-white/55">
          <p>Your feed is empty. Add a few sample friends to see their sessions, or finish a workout and share it.</p>
          <button onClick={goFriends} className="btn-primary">
            Find friends
          </button>
        </div>
      ) : (
        posts.map((p) => <PostCard key={p.id} post={p} myName={name} />)
      )}
    </div>
  );
}

function PostCard({ post, myName }: { post: Post; myName: string }) {
  const { likes, comments, toggleLike, addComment, deleteComment, deletePost } = useApp();
  const today = useToday();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const mine = post.author === "me";
  const author = mine ? myName : personById(post.author)?.name ?? "Someone";
  const liked = likes.includes(post.id);
  const list = comments[post.id] ?? [];
  const count = (post.likes ?? 0) + (liked ? 1 : 0);

  return (
    <article className="card p-4">
      <header className="flex items-center gap-3">
        <Avatar name={author} />
        <div className="flex-1">
          <p className="text-sm font-medium">
            {author}
            {!mine && <span className="ml-2 text-[10px] uppercase tracking-[0.14em] text-white/30">Sample</span>}
          </p>
          <p className="text-xs text-white/40">{fmtDay(post.date)}</p>
        </div>
        {mine && (
          <button onClick={() => deletePost(post.id)} className="text-[11px] text-white/35 underline">
            Delete
          </button>
        )}
      </header>
      {post.workout && (
        <div className="mt-3 rounded-xl bg-white/[0.04] p-3">
          <p className="text-sm font-medium">{post.workout.name}</p>
          <p className="mt-0.5 text-xs text-white/45">
            {post.workout.minutes} min · {post.workout.calories} kcal
          </p>
        </div>
      )}
      {post.text && <p className="mt-3 whitespace-pre-wrap text-sm text-white/75">{post.text}</p>}
      <footer className="mt-3 flex gap-5 text-xs text-white/50">
        <button onClick={() => toggleLike(post.id)} aria-pressed={liked} className={`flex items-center gap-1.5 ${liked ? "text-luna" : ""}`}>
          <Icon name="heart" size={15} className={liked ? "fill-current" : ""} /> {count > 0 ? count : "Like"}
        </button>
        <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex items-center gap-1.5">
          <Icon name="message" size={15} /> {list.length > 0 ? list.length : "Comment"}
        </button>
      </footer>
      {open && (
        <div className="mt-3 space-y-2 border-t border-white/[0.07] pt-3">
          {list.map((c) => (
            <p key={c.id} className="flex justify-between gap-3 text-sm text-white/70">
              <span>
                <span className="text-white/40">{myName}: </span>
                {c.text}
              </span>
              <button onClick={() => deleteComment(post.id, c.id)} className="shrink-0 text-[11px] text-white/30 underline">
                Delete
              </button>
            </p>
          ))}
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              addComment(post.id, text, today);
              setText("");
            }}
          >
            <input className="input" maxLength={300} placeholder="Add a comment" aria-label="Add a comment" value={text} onChange={(e) => setText(e.target.value)} />
            <button type="submit" disabled={!text.trim()} className="btn-ghost !px-4 disabled:opacity-40">
              Post
            </button>
          </form>
        </div>
      )}
    </article>
  );
}

/* ---------- friends ---------- */

function PersonRow({ p, action }: { p: Person; action: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 px-4 py-3.5">
      <Avatar name={p.name} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{p.name}</p>
        <p className="truncate text-xs text-white/45">
          Level {p.level} · {p.streak}-day streak · {p.bio}
        </p>
      </div>
      {action}
    </li>
  );
}

function Friends() {
  const { friends, toggleFriend } = useApp();
  const mine = PEOPLE.filter((p) => friends.includes(p.id));
  const others = PEOPLE.filter((p) => !friends.includes(p.id));
  return (
    <div className="space-y-5">
      <section>
        <h2 className="eyebrow mb-3">Your friends · {mine.length}</h2>
        {mine.length === 0 ? (
          <div className="card p-5 text-sm text-white/45">No friends yet. Add some below.</div>
        ) : (
          <ul className="card divide-y divide-white/[0.07] overflow-hidden">
            {mine.map((p) => (
              <PersonRow key={p.id} p={p} action={<button onClick={() => toggleFriend(p.id)} className="chip">Remove</button>} />
            ))}
          </ul>
        )}
      </section>
      {others.length > 0 && (
        <section>
          <h2 className="eyebrow mb-3">Suggested (sample profiles)</h2>
          <ul className="card divide-y divide-white/[0.07] overflow-hidden">
            {others.map((p) => (
              <PersonRow key={p.id} p={p} action={<button onClick={() => toggleFriend(p.id)} className="chip bg-luna text-black">Add</button>} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/* ---------- groups ---------- */

function Groups() {
  const { joinedGroups, toggleGroup, myGroups, createGroup, deleteGroup, logs, name } = useApp();
  const [nameIn, setNameIn] = useState("");
  const [blurb, setBlurb] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const myPts = pointsFor(logs, 7);

  return (
    <div className="space-y-5">
      <ul className="space-y-3">
        {GROUPS.map((g) => {
          const joined = joinedGroups.includes(g.id);
          const board = [...g.members.map((id) => ({ name: personById(id)!.name, pts: personById(id)!.weekPts, me: false })), ...(joined ? [{ name: `${name} (you)`, pts: myPts, me: true }] : [])].sort((a, b) => b.pts - a.pts);
          return (
            <li key={g.id} className="card p-4">
              <div className="flex items-start gap-3">
                <div className="flex-1">
                  <p className="text-sm font-medium">{g.name}</p>
                  <p className="mt-0.5 text-xs text-white/45">
                    {g.blurb} {g.members.length + (joined ? 1 : 0)} members.
                  </p>
                </div>
                <button onClick={() => toggleGroup(g.id)} className={`chip ${joined ? "" : "bg-luna text-black"}`}>
                  {joined ? "Leave" : "Join"}
                </button>
              </div>
              {joined && (
                <>
                  <button onClick={() => setOpen(open === g.id ? null : g.id)} aria-expanded={open === g.id} className="mt-3 text-xs text-white/55 underline underline-offset-4">
                    {open === g.id ? "Hide this week" : "This week"}
                  </button>
                  {open === g.id && (
                    <ol className="mt-2 space-y-1 text-sm">
                      {board.map((b, n) => (
                        <li key={b.name} className={`flex justify-between ${b.me ? "text-luna-light" : "text-white/70"}`}>
                          <span>
                            {n + 1}. {b.name}
                          </span>
                          <span className="tabular-nums text-white/50">{b.pts.toLocaleString()} pts</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </>
              )}
            </li>
          );
        })}
      </ul>

      <section>
        <h2 className="eyebrow mb-3">Your groups</h2>
        {myGroups.length > 0 && (
          <ul className="card mb-3 divide-y divide-white/[0.07] overflow-hidden">
            {myGroups.map((g) => (
              <li key={g.id} className="flex items-center justify-between px-4 py-3.5">
                <div>
                  <p className="text-sm font-medium">{g.name}</p>
                  <p className="text-xs text-white/45">{g.blurb || "Just you for now."}</p>
                </div>
                <button onClick={() => deleteGroup(g.id)} className="chip">Delete</button>
              </li>
            ))}
          </ul>
        )}
        <form
          className="card space-y-2 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            createGroup(nameIn, blurb);
            setNameIn("");
            setBlurb("");
          }}
        >
          <input id="g-name" className="input" maxLength={30} placeholder="Group name" aria-label="Group name" value={nameIn} onChange={(e) => setNameIn(e.target.value)} />
          <input id="g-blurb" className="input" maxLength={80} placeholder="What's it for? (optional)" aria-label="Group description" value={blurb} onChange={(e) => setBlurb(e.target.value)} />
          <button type="submit" disabled={!nameIn.trim()} className="btn-ghost w-full disabled:opacity-40">
            Create group
          </button>
          <p className="text-[11px] text-white/35">Groups you create are private to this device. Inviting real people needs accounts, which aren't built yet.</p>
        </form>
      </section>
    </div>
  );
}

/* ---------- challenges ---------- */

function Challenges() {
  const { commChallenges, joinCommChallenge, leaveCommChallenge, logs } = useApp();
  const today = useToday();
  return (
    <ul className="space-y-3">
      {COMM_CHALLENGES.map((c) => {
        const start = commChallenges[c.id];
        const pr = start ? challengeProgress(c, start, logs, today) : null;
        const mine = pr?.value ?? 0;
        const shared = c.sample + mine;
        return (
          <li key={c.id} className="card space-y-3 p-4">
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <p className="text-sm font-medium">{c.title}</p>
                <p className="mt-0.5 text-xs text-white/45">
                  {c.desc} {c.days} days.
                </p>
              </div>
              {pr && !pr.ended ? (
                <button onClick={() => leaveCommChallenge(c.id)} className="chip">Leave</button>
              ) : (
                <button onClick={() => joinCommChallenge(c.id, today)} className="chip bg-luna text-black">
                  {pr?.ended ? "Join again" : "Join"}
                </button>
              )}
            </div>
            {pr && (
              <div>
                <div className="flex justify-between text-xs text-white/55">
                  <span>
                    You: {Math.min(mine, c.goal)} / {c.goal} {c.unit}
                  </span>
                  <span>{pr.ended ? (mine >= c.goal ? "Completed" : "Ended") : `${pr.daysLeft} day${pr.daysLeft === 1 ? "" : "s"} left`}</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div className="glow-fill h-full" style={{ width: `${Math.min(100, (mine / c.goal) * 100)}%` }} />
                </div>
              </div>
            )}
            <div>
              <div className="flex justify-between text-xs text-white/45">
                <span>Together (with sample members)</span>
                <span className="tabular-nums">
                  {shared.toLocaleString()} / {c.shared.toLocaleString()} {c.unit}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-moon" style={{ width: `${Math.min(100, (shared / c.shared) * 100)}%` }} />
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}


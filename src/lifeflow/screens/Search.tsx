import { useMemo, useState } from "react";
import { useData } from "../data/store";
import { formatDate } from "../lib/dates";
import { hrefFor, type Route } from "../lib/route";
import { useComposer } from "../forms/Composer";
import { EmptyState } from "../ui/EmptyState";
import { Glass } from "../ui/Glass";
import { PageHead } from "../ui/PageHead";

type Kind = "Task" | "Event" | "Note" | "Goal" | "Study" | "Homework" | "Routine";
const KINDS: Kind[] = ["Task", "Event", "Note", "Goal", "Study", "Homework", "Routine"];

interface Result { key: string; kind: Kind; title: string; detail: string; open: () => void; href?: string }

export function Search() {
  const data = useData();
  const composer = useComposer();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<Kind | "All">("All");
  const q = query.trim().toLowerCase();

  const results = useMemo<Result[]>(() => {
    if (!q) return [];
    const hit = (...s: (string | undefined)[]) => s.some((x) => x?.toLowerCase().includes(q));
    const out: Result[] = [];
    const nav = (r: Route, id: string) => hrefFor(r, id);
    data.tasks.forEach((t) => hit(t.title, t.description) && out.push({ key: `t${t.id}`, kind: "Task", title: t.title, detail: t.dueDate ? `Due ${formatDate(t.dueDate, { month: "short", day: "numeric" })}` : "No due date", open: () => composer.editTask(t) }));
    data.events.forEach((e) => hit(e.title, e.description, e.location) && out.push({ key: `e${e.id}`, kind: "Event", title: e.title, detail: formatDate(e.date, { weekday: "short", month: "short", day: "numeric" }), open: () => composer.editEvent(e) }));
    data.notes.forEach((n) => hit(n.title, n.body, n.tags.join(" "), n.folder) && out.push({ key: `n${n.id}`, kind: "Note", title: n.title, detail: n.body.slice(0, 80), open: () => undefined, href: nav("notes", n.id) }));
    data.goals.forEach((g) => hit(g.title, g.description, g.milestones.map((m) => m.title).join(" ")) && out.push({ key: `g${g.id}`, kind: "Goal", title: g.title, detail: g.completed ? "Completed" : "Active", open: () => undefined, href: nav("goals", g.id) }));
    data.decks.forEach((d) => hit(d.title, d.cards.map((c) => `${c.front} ${c.back}`).join(" ")) && out.push({ key: `d${d.id}`, kind: "Study", title: d.title, detail: `Deck · ${d.cards.length} cards`, open: () => undefined, href: nav("study", d.id) }));
    data.quizzes.forEach((z) => hit(z.title, z.questions.map((x) => x.prompt).join(" ")) && out.push({ key: `z${z.id}`, kind: "Study", title: z.title, detail: `Quiz · ${z.questions.length} questions`, open: () => undefined, href: nav("study", z.id) }));
    data.homework.forEach((h) => hit(h.title, h.details, h.workspace, h.subject, h.className) && out.push({ key: `h${h.id}`, kind: "Homework", title: h.title, detail: h.subject, open: () => undefined, href: nav("homework", h.id) }));
    data.habits.forEach((h) => hit(h.title) && out.push({ key: `r${h.id}`, kind: "Routine", title: h.title, detail: h.paused ? "Paused" : "Habit", open: () => undefined, href: nav("routines", h.id) }));
    return out;
  }, [q, data, composer]);

  const shown = kind === "All" ? results : results.filter((r) => r.kind === kind);
  const counts = (k: Kind) => results.filter((r) => r.kind === k).length;

  return (
    <div className="page">
      <PageHead eyebrow="Search" title="Find anything" sub="Searches your tasks, events, notes, goals, study material, homework and habits." />
      <Glass pad="sm" className="task-toolbar">
        <div className="field">
          <label className="sr-only" htmlFor="gs">Search everything</label>
          <input id="gs" className="input" type="search" placeholder="Search everything" value={query} onChange={(e) => setQuery(e.target.value)} autoFocus />
        </div>
        <div className="segmented" role="group" aria-label="Filter by type">
          <button aria-pressed={kind === "All"} onClick={() => setKind("All")}>All · {results.length}</button>
          {KINDS.map((k) => <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{k} · {counts(k)}</button>)}
        </div>
      </Glass>
      <div aria-live="polite" className="sr-only">{q ? `${shown.length} results` : ""}</div>
      {!q ? (
        <Glass><EmptyState title="Start typing">Results appear as you type.</EmptyState></Glass>
      ) : shown.length === 0 ? (
        <Glass><EmptyState title="No results">Nothing matches “{query.trim()}”{kind !== "All" ? ` in ${kind.toLowerCase()}s` : ""}.</EmptyState></Glass>
      ) : (
        <ul className="task-list">
          {shown.map((r) => (
            <li key={r.key}>
              {r.href ? (
                <a className="note-item" href={r.href} style={{ textDecoration: "none" }}><ResultBody r={r} /></a>
              ) : (
                <button className="note-item" onClick={r.open}><ResultBody r={r} /></button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const ResultBody = ({ r }: { r: Result }) => (
  <>
    <span className="task-title">{r.title}</span>
    <span className="task-meta"><span className="chip">{r.kind}</span><span>{r.detail}</span></span>
  </>
);

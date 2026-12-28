import { useMemo, useState } from "react";
import { actions, getSnapshot as snapshot, newId, nowIso, useData } from "../data/store";
import type { PlanItem, Proposal } from "../data/types";
import { formatDate, formatMinutes, inputToMinutes, minutesToInput, occurrencesBetween } from "../lib/dates";
import { feedback } from "../lib/feedback";
import { Button } from "./Button";
import { Glass } from "./Glass";

const DURATIONS = [15, 30, 45, 60, 90, 120, 180];
const fmt = (x: { date: string; start: number; end: number; allDay: boolean }, hour12: boolean) =>
  `${formatDate(x.date, { weekday: "short", month: "short", day: "numeric" })}${x.allDay ? ", all day" : `, ${formatMinutes(x.start, hour12)}–${formatMinutes(x.end, hour12)}`}`;

/** Applies an accepted proposal to the real data. Skips exact duplicates so double-clicks or retries never double-create. */
export function applyProposal(p: Proposal): { created: number; skipped: number } {
  let created = 0, skipped = 0;
  if (p.kind === "plan") {
    const data = snapshot();
    for (const it of p.items) {
      if (it.kind === "event") {
        if (data.events.some((e) => e.title === it.title && e.date === it.date && e.start === it.start)) { skipped++; continue; }
        actions.addEvent({ title: it.title, description: "", location: "", date: it.date, allDay: false, start: it.start, end: it.end, category: it.category, repeat: "none", repeatUntil: null });
      } else {
        if (data.tasks.some((t) => !t.done && t.title === it.title && t.dueDate === it.date)) { skipped++; continue; }
        actions.addTask({ title: it.title, description: "", category: it.category, priority: "medium", dueDate: it.date, repeat: "none" });
      }
      created++;
    }
  } else if (p.kind === "changes") {
    for (const c of p.changes) {
      const ev = snapshot().events.find((e) => e.id === c.eventId);
      // Only act if the event still exists exactly as it was when the change was proposed.
      if (!ev || ev.date !== c.from.date || ev.start !== c.from.start || ev.end !== c.from.end) { skipped++; continue; }
      if (c.action === "delete") actions.deleteEvent(ev.id);
      else if (c.to) actions.updateEvent(ev.id, { date: c.to.date, start: c.to.start, end: c.to.end });
      created++;
    }
  } else if (p.kind === "lesson") {
    const body = [p.summary, ...p.sections.map((x) => `${x.heading}\n${x.body}`), ...(p.practice.length ? [`Practice questions\n${p.practice.map((q, i) => `${i + 1}. ${q}`).join("\n")}`] : [])].filter(Boolean).join("\n\n");
    const now = nowIso();
    actions.save("notes", { id: newId(), title: p.title, body, folder: "Lessons", tags: ["lesson"], subject: p.subject, pinned: false, createdAt: now, updatedAt: now });
    created = 1;
  } else if (p.kind === "deck") {
    actions.save("decks", { id: newId(), title: p.title, subject: p.subject, cards: p.cards.map((c) => ({ id: newId(), ...c })), createdAt: nowIso() });
    created = 1;
  } else {
    actions.save("quizzes", { id: newId(), title: p.title, subject: p.subject, questions: p.questions.map((q) => ({ id: newId(), ...q })), createdAt: nowIso() });
    created = 1;
  }
  return { created, skipped };
}

export function ProposalCard({ proposal, onResolve, onAskAnother, disabled }: {
  proposal: Proposal;
  onResolve: (status: "accepted" | "dismissed", edited: Proposal, note?: string) => void;
  onAskAnother?: () => void;
  disabled?: boolean;
}) {
  const { events, settings } = useData();
  const [draft, setDraft] = useState<Proposal>(proposal);
  const [result, setResult] = useState<string | null>(null);
  const pending = proposal.status === "pending";

  const conflicts = useMemo(() => {
    const out = new Map<string, string[]>();
    if (draft.kind !== "plan") return out;
    for (const it of draft.items) {
      if (it.kind !== "event") continue;
      const names: string[] = [];
      occurrencesBetween(events, it.date, it.date).forEach((o) => {
        if (!o.event.allDay && o.event.start < it.end && o.event.end > it.start) names.push(o.event.title);
      });
      draft.items.forEach((o) => { if (o.id !== it.id && o.kind === "event" && o.date === it.date && o.start < it.end && o.end > it.start) names.push(`${o.title} (this plan)`); });
      if (names.length) out.set(it.id, names);
    }
    return out;
  }, [draft, events]);

  const upd = (id: string, patch: Partial<PlanItem>) =>
    setDraft((d) => (d.kind === "plan" ? { ...d, items: d.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) } : d));

  const count = draft.kind === "plan" ? draft.items.length : draft.kind === "changes" ? draft.changes.length : draft.kind === "lesson" ? draft.sections.length : draft.kind === "deck" ? draft.cards.length : draft.questions.length;
  const label = { plan: "Suggested plan", changes: "Suggested changes to existing events", lesson: "Suggested lesson", deck: "Suggested flashcards", quiz: "Suggested quiz" }[draft.kind];
  const hasDelete = draft.kind === "changes" && draft.changes.some((c) => c.action === "delete");
  const [confirming, setConfirming] = useState(false);

  const accept = () => {
    const r = applyProposal(draft);
    feedback("success");
    const note = draft.kind === "plan" ? `Added ${r.created} ${r.created === 1 ? "item" : "items"}${r.skipped ? `, skipped ${r.skipped} that already existed` : ""}.`
      : draft.kind === "changes" ? `Applied ${r.created} ${r.created === 1 ? "change" : "changes"}${r.skipped ? `, skipped ${r.skipped} because the event had changed or was gone` : ""}.`
      : draft.kind === "lesson" ? "Saved to Notes, in the Lessons folder." : "Saved to Study.";
    setResult(note);
    onResolve("accepted", draft, note);
  };

  return (
    <Glass tone="strong" pad="sm" className="proposal" aria-label={label}>
      <div className="section-head"><strong>{label}</strong><span className="chip">{pending ? "Not saved yet" : proposal.status === "accepted" ? "Saved" : "Dismissed"}</span></div>
      {draft.kind === "plan" && draft.summary && <p className="page-sub" style={{ marginBottom: 8 }}>{draft.summary}</p>}

      {draft.kind === "plan" && (
        <ul className="mini-list">
          {draft.items.map((it) => {
            const c = conflicts.get(it.id);
            return (
              <li key={it.id} className="plan-row" data-cat={it.category}>
                <span className="chip">{it.kind === "event" ? "Event" : "Task"}</span>
                {pending ? (
                  <>
                    <input className="input" aria-label="Title" value={it.title} onChange={(e) => upd(it.id, { title: e.target.value })} />
                    <input className="input" type="date" aria-label={`Date for ${it.title}`} value={it.date} onChange={(e) => e.target.value && upd(it.id, { date: e.target.value })} />
                    {it.kind === "event" && (
                      <>
                        <input className="input" type="time" aria-label={`Start time for ${it.title}`} value={minutesToInput(it.start)}
                          onChange={(e) => { const m = inputToMinutes(e.target.value); if (m !== null) upd(it.id, { start: m, end: Math.min(1440, m + (it.end - it.start)) }); }} />
                        <select className="input" aria-label={`Duration for ${it.title}`} value={it.end - it.start}
                          onChange={(e) => upd(it.id, { end: Math.min(1440, it.start + Number(e.target.value)) })}>
                          {[...new Set([...DURATIONS, it.end - it.start])].sort((a, b) => a - b).map((d) => <option key={d} value={d}>{d} min</option>)}
                        </select>
                      </>
                    )}
                    <Button size="sm" variant="ghost" aria-label={`Remove ${it.title}`} onClick={() => setDraft((d) => (d.kind === "plan" ? { ...d, items: d.items.filter((x) => x.id !== it.id) } : d))}>Remove</Button>
                  </>
                ) : (
                  <span>{it.title} · {formatDate(it.date, { weekday: "short", month: "short", day: "numeric" })}{it.kind === "event" && ` · ${formatMinutes(it.start, settings.hour12)}–${formatMinutes(it.end, settings.hour12)}`}</span>
                )}
                {c && pending && <span className="field-error" role="status">Overlaps: {c.join(", ")}</span>}
              </li>
            );
          })}
        </ul>
      )}

      {draft.kind === "changes" && (
        <>
          {draft.summary && <p className="page-sub" style={{ marginBottom: 8 }}>{draft.summary}</p>}
          <ul className="mini-list">
            {draft.changes.map((c) => (
              <li key={c.id} className="plan-row" data-del={c.action === "delete" ? true : undefined}>
                <span className={c.action === "delete" ? "chip chip--danger" : "chip"}>{c.action === "delete" ? "Delete" : "Move"}</span>
                <span><strong>{c.title}</strong>: {fmt(c.from, settings.hour12)}{c.to ? <> → <strong>{fmt({ ...c.to, allDay: c.from.allDay }, settings.hour12)}</strong></> : " (will be removed)"}</span>
                {c.recurring && <span className="field-error">Repeating event: this affects the whole series.</span>}
                {pending && <Button size="sm" variant="ghost" aria-label={`Leave ${c.title} unchanged`} onClick={() => setDraft((d) => (d.kind === "changes" ? { ...d, changes: d.changes.filter((x) => x.id !== c.id) } : d))}>Leave unchanged</Button>}
              </li>
            ))}
          </ul>
        </>
      )}

      {draft.kind === "lesson" && (
        <>
          <p><strong>{draft.title}</strong> · {draft.subject}</p>
          {draft.summary && <p className="page-sub">{draft.summary}</p>}
          <ul className="mini-list">{draft.sections.map((x, i) => <li key={i}><strong>{x.heading}</strong><p style={{ whiteSpace: "pre-wrap" }}>{x.body}</p></li>)}</ul>
          {draft.practice.length > 0 && <><p className="eyebrow" style={{ marginTop: 8 }}>Practice questions</p><ol style={{ paddingLeft: 20 }}>{draft.practice.map((q, i) => <li key={i}>{q}</li>)}</ol></>}
        </>
      )}

      {draft.kind === "deck" && (
        <>
          <p><strong>{draft.title}</strong> · {draft.subject}</p>
          <ul className="mini-list">
            {draft.cards.map((c, i) => (
              <li key={i} className="plan-row"><span><strong>{c.front}</strong> → {c.back}</span>
                {pending && <Button size="sm" variant="ghost" aria-label={`Remove card ${c.front}`} onClick={() => setDraft((d) => (d.kind === "deck" ? { ...d, cards: d.cards.filter((_, k) => k !== i) } : d))}>Remove</Button>}</li>
            ))}
          </ul>
        </>
      )}

      {draft.kind === "quiz" && (
        <>
          <p><strong>{draft.title}</strong> · {draft.subject}</p>
          <ol className="mini-list" style={{ paddingLeft: 20 }}>
            {draft.questions.map((q, i) => (
              <li key={i}>{q.prompt}
                <ul>{q.options.map((o, k) => <li key={k} style={k === q.answer ? { fontWeight: 700 } : undefined}>{o}{k === q.answer ? " ✓" : ""}</li>)}</ul>
                {pending && <Button size="sm" variant="ghost" aria-label={`Remove question ${i + 1}`} onClick={() => setDraft((d) => (d.kind === "quiz" ? { ...d, questions: d.questions.filter((_, k) => k !== i) } : d))}>Remove</Button>}
              </li>
            ))}
          </ol>
        </>
      )}

      {pending ? (
        <div className="actions-row" style={{ justifyContent: "flex-start", marginTop: 12 }}>
          {draft.kind === "changes" ? (
            confirming ? (
              <>
                <p className="field-error" role="alert" style={{ flexBasis: "100%" }}>{hasDelete ? "This will delete existing events and cannot be undone." : "This will change existing events."} Apply {count} {count === 1 ? "change" : "changes"}?</p>
                <Button variant={hasDelete ? "danger" : "primary"} disabled={count === 0 || disabled} onClick={accept}>Yes, apply</Button>
                <Button onClick={() => setConfirming(false)}>Go back</Button>
              </>
            ) : <Button variant="primary" disabled={count === 0 || disabled} onClick={() => setConfirming(true)}>Review and apply {count}</Button>
          ) : (
            <Button variant="primary" disabled={count === 0 || disabled} onClick={accept}>{draft.kind === "plan" ? `Add ${count} to my planner` : draft.kind === "lesson" ? "Save as a note" : "Save to Study"}</Button>
          )}
          {onAskAnother && draft.kind === "plan" && <Button onClick={onAskAnother} disabled={disabled}>Suggest another</Button>}
          <Button variant="ghost" onClick={() => onResolve("dismissed", draft)}>Dismiss</Button>
        </div>
      ) : (
        <p className="field-hint" role="status" style={{ marginTop: 8 }}>{result ?? (proposal.status === "accepted" ? "Saved." : "Dismissed. Nothing was saved.")}</p>
      )}
    </Glass>
  );
}

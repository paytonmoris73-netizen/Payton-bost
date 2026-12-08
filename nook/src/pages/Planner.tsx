import { useState } from "react";
import { useStore, useAllSubjects } from "../store";
import { Icon } from "../components/Icon";
import { Modal } from "../components/Modal";
import { EmptyState } from "../components/EmptyState";
import { fmtDate, fmtDue, startOfDay, DAY_MS } from "../lib";
import { subjectName } from "../data";
import { buildExamPlan, rescheduleMissed } from "../planner";
import { notify } from "../components/Toast";
import type { Priority } from "../types";

function priorityOf(dueAt: number): Priority {
  const days = (dueAt - Date.now()) / DAY_MS;
  if (days < 1) return "high";
  if (days < 3) return "medium";
  return "low";
}
const DOT: Record<Priority, string> = { high: "bg-red", medium: "bg-amber", low: "bg-green" };

export default function Planner() {
  const subjects = useAllSubjects();
  const assignments = useStore((s) => s.assignments);
  const addAssignment = useStore((s) => s.addAssignment);
  const updateAssignment = useStore((s) => s.updateAssignment);
  const deleteAssignment = useStore((s) => s.deleteAssignment);
  const examPlans = useStore((s) => s.examPlans);
  const createExamPlan = useStore((s) => s.createExamPlan);
  const updateExamPlan = useStore((s) => s.updateExamPlan);
  const deleteExamPlan = useStore((s) => s.deleteExamPlan);

  const [addModal, setAddModal] = useState(false);
  const [examModal, setExamModal] = useState(false);
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [minutes, setMinutes] = useState(30);
  const [subjectId, setSubjectId] = useState<string | null>(null);

  const [examName, setExamName] = useState("");
  const [examSubject, setExamSubject] = useState<string | null>(null);
  const [examDate, setExamDate] = useState("");
  const [examTopics, setExamTopics] = useState("");

  const sorted = [...assignments].filter((a) => a.completion < 100).sort((a, b) => a.dueAt - b.dueAt);
  const done = [...assignments].filter((a) => a.completion >= 100);

  const today = startOfDay(Date.now());
  const week = Array.from({ length: 7 }, (_, i) => today + i * DAY_MS);

  function createAssignment() {
    if (!title.trim() || !dueDate) return;
    addAssignment({ title: title.trim(), subjectId, dueAt: new Date(dueDate).getTime(), estimatedMinutes: minutes, completion: 0, notes: "" });
    setAddModal(false);
    setTitle("");
    setDueDate("");
  }

  function createExam() {
    if (!examName.trim() || !examDate) return;
    const topics = examTopics.split(",").map((t) => t.trim()).filter(Boolean);
    const date = new Date(examDate).getTime();
    createExamPlan({ examName: examName.trim(), subjectId: examSubject, examDate: date, topics, days: buildExamPlan(topics, date) });
    setExamModal(false);
    setExamName("");
    setExamTopics("");
  }

  function reschedule(planId: string) {
    const plan = examPlans.find((p) => p.id === planId);
    if (!plan) return;
    updateExamPlan(planId, { days: rescheduleMissed(plan.days) });
    notify("No worries — your plan's been adjusted.", "success");
  }

  return (
    <div className="flex flex-col gap-5 px-4 pb-6 pt-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-ink">Planner</h1>
        <button className="icon-btn bg-accent text-on-accent" onClick={() => setAddModal(true)} aria-label="Add assignment">
          <Icon name="plus" size={18} />
        </button>
      </div>

      <div className="flex justify-between gap-1">
        {week.map((d) => {
          const count = assignments.filter((a) => startOfDay(a.dueAt) === d && a.completion < 100).length;
          return (
            <div key={d} className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-2 ${d === today ? "bg-accent-soft" : ""}`}>
              <span className="text-[10px] font-bold uppercase text-ink-faint">{new Date(d).toLocaleDateString(undefined, { weekday: "narrow" })}</span>
              <span className={`text-sm font-bold ${d === today ? "text-accent-dark" : "text-ink"}`}>{new Date(d).getDate()}</span>
              {count > 0 && <span className="h-1.5 w-1.5 rounded-full bg-accent" />}
            </div>
          );
        })}
      </div>

      <div>
        <h2 className="mb-2 font-display text-base font-bold text-ink">Assignments</h2>
        {sorted.length === 0 ? (
          <EmptyState icon="calendar" title="You're all caught up!" body="No assignments due — add one to start planning." />
        ) : (
          <div className="card divide-y divide-line">
            {sorted.map((a) => (
              <div key={a.id} className="flex items-center gap-3 px-4 py-3">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${DOT[priorityOf(a.dueAt)]}`} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">{a.title}</p>
                  <p className="text-xs text-ink-faint">{subjectName(a.subjectId, subjects)} · {fmtDue(a.dueAt)} · {a.estimatedMinutes}m</p>
                  <div className="mt-1.5 h-1.5 w-full max-w-[160px] overflow-hidden rounded-full bg-surface-2">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${a.completion}%` }} />
                  </div>
                </div>
                <button
                  className="icon-btn h-8 w-8"
                  onClick={() => updateAssignment(a.id, { completion: a.completion >= 100 ? 0 : Math.min(100, a.completion + 25) })}
                  aria-label="Mark progress"
                >
                  <Icon name="check" size={14} />
                </button>
                <button className="icon-btn h-8 w-8" onClick={() => deleteAssignment(a.id)} aria-label="Delete">
                  <Icon name="trash" size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-ink">Exam Mode</h2>
          <button className="btn-sm btn-secondary" onClick={() => setExamModal(true)}>
            <Icon name="target" size={14} /> New plan
          </button>
        </div>
        {examPlans.length === 0 ? (
          <EmptyState icon="target" title="No exam plans yet" body="Add an exam date and topics — Nook will build a day-by-day schedule." />
        ) : (
          <div className="flex flex-col gap-3">
            {examPlans.map((p) => {
              const missedCount = p.days.filter((d) => d.date < today && !d.done).length;
              return (
                <div key={p.id} className="card p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <div>
                      <p className="font-display font-bold text-ink">{p.examName}</p>
                      <p className="text-xs text-ink-faint">{subjectName(p.subjectId, subjects)} · {fmtDue(p.examDate)}</p>
                    </div>
                    <button className="icon-btn h-8 w-8" onClick={() => deleteExamPlan(p.id)} aria-label="Delete plan">
                      <Icon name="trash" size={13} />
                    </button>
                  </div>
                  {missedCount > 0 && (
                    <button onClick={() => reschedule(p.id)} className="mb-2 flex w-full items-center gap-2 rounded-xl bg-amber-soft px-3 py-2 text-left text-xs font-semibold text-amber">
                      <Icon name="refresh" size={14} /> {missedCount} day{missedCount === 1 ? "" : "s"} missed — tap to adjust the plan
                    </button>
                  )}
                  <div className="space-y-1.5">
                    {p.days.map((d, i) => (
                      <button
                        key={i}
                        onClick={() => updateExamPlan(p.id, { days: p.days.map((x, j) => (j === i ? { ...x, done: !x.done } : x)) })}
                        className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs ${d.done ? "bg-green-soft text-green line-through" : "bg-surface-2 text-ink"}`}
                      >
                        <Icon name={d.done ? "check" : "square"} size={13} />
                        <span className="font-semibold">{fmtDate(d.date)}</span> — {d.topic}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {done.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm font-semibold text-ink-faint">{done.length} completed</summary>
        </details>
      )}

      <Modal open={addModal} onClose={() => setAddModal(false)} title="New assignment">
        <div className="flex flex-col gap-3">
          <input className="input" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <input className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          <div className="flex items-center gap-2">
            <label className="text-sm text-ink-soft">Estimated minutes</label>
            <input className="input w-20" type="number" min={5} value={minutes} onChange={(e) => setMinutes(parseInt(e.target.value) || 5)} />
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => setSubjectId(null)} className={subjectId === null ? "chip-active" : "chip"}>No subject</button>
            {subjects.map((s) => (
              <button key={s.id} onClick={() => setSubjectId(s.id)} className={subjectId === s.id ? "chip-active" : "chip"}>{s.emoji} {s.name}</button>
            ))}
          </div>
          <button className="btn-primary" onClick={createAssignment} disabled={!title.trim() || !dueDate}>Add assignment</button>
        </div>
      </Modal>

      <Modal open={examModal} onClose={() => setExamModal(false)} title="New exam plan" wide>
        <div className="flex flex-col gap-3">
          <input className="input" placeholder="Exam name (e.g. Algebra Midterm)" value={examName} onChange={(e) => setExamName(e.target.value)} />
          <input className="input" type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
          <div className="flex flex-wrap gap-1.5">
            {subjects.map((s) => (
              <button key={s.id} onClick={() => setExamSubject(s.id)} className={examSubject === s.id ? "chip-active" : "chip"}>{s.emoji} {s.name}</button>
            ))}
          </div>
          <textarea className="textarea" placeholder="Topics, comma-separated (e.g. Fractions, Linear equations, Functions)" value={examTopics} onChange={(e) => setExamTopics(e.target.value)} />
          <button className="btn-primary" onClick={createExam} disabled={!examName.trim() || !examDate}>Build schedule</button>
        </div>
      </Modal>
    </div>
  );
}

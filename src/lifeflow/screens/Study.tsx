import { useEffect, useMemo, useState, type FormEvent } from "react";
import { actions, getSnapshot, newId, nowIso, useData } from "../data/store";
import { addDays, formatDate, todayIn } from "../lib/dates";
import { useNow } from "../lib/useNow";
import { feedback } from "../lib/feedback";
import { SUBJECTS, type Deck, type Quiz, type Subject } from "../data/types";
import { hrefFor, useRouteParam } from "../lib/route";
import { BarChart } from "../ui/BarChart";
import { Icon } from "../ui/Icon";
import { IconTile } from "../ui/IconTile";
import { Button } from "../ui/Button";
import { ConfirmButton } from "../ui/ConfirmButton";
import { Dialog } from "../ui/Dialog";
import { EmptyState } from "../ui/EmptyState";
import { SelectField, TextField } from "../ui/Field";
import { Glass } from "../ui/Glass";
import { PageHead } from "../ui/PageHead";
import { ProgressRing } from "../ui/ProgressRing";

type Mode = { kind: "list" } | { kind: "review"; deck: Deck; all: boolean } | { kind: "quiz"; quiz: Quiz };

/** Leitner spaced repetition: days until next review for each box. */
const BOX_DAYS = [1, 1, 3, 7, 14];
/** Questions answered wrongly before, worst first. */
const weakQuestions = (q: Quiz) =>
  q.questions.filter((x) => (x.missed ?? 0) > 0 && (x.missed ?? 0) / (x.seen || 1) > 0.3).sort((a, b) => (b.missed ?? 0) / (b.seen || 1) - (a.missed ?? 0) / (a.seen || 1)).slice(0, 10);
const isDue = (c: Deck["cards"][number], today: string) => !c.due || c.due <= today;

const shuffle = <T,>(a: T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
};

export function Study() {
  const { decks, quizzes, sessions, settings } = useData();
  const { today } = useNow(settings.timeZone);
  const param = useRouteParam();
  const [mode, setMode] = useState<Mode>({ kind: "list" });
  const [editDeck, setEditDeck] = useState<Deck | "new" | null>(null);
  const [editQuiz, setEditQuiz] = useState<Quiz | "new" | null>(null);
  const [tab, setTab] = useState<"cards" | "quizzes" | "guides">("cards");
  const { notes } = useData();
  const guides = notes.filter((n) => n.folder === "Lessons");
  const wellKnown = decks.reduce((n, d) => n + d.cards.filter((c) => (c.box ?? 0) >= 3).length, 0);
  const weekBars = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((d) => ({
    label: formatDate(d, { weekday: "narrow" }),
    value: sessions.filter((x) => todayIn(settings.timeZone, new Date(x.at)) === d).length,
  }));

  useEffect(() => {
    const d = decks.find((x) => x.id === param);
    const q = quizzes.find((x) => x.id === param);
    if (d) setEditDeck(d);
    else if (q) setEditQuiz(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [param]);

  const cardCount = useMemo(() => decks.reduce((n, d) => n + d.cards.length, 0), [decks]);
  const recent = useMemo(() => [...sessions].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5), [sessions]);

  if (mode.kind === "review") return <Review deck={mode.deck} all={mode.all} today={today} onExit={() => setMode({ kind: "list" })} />;
  if (mode.kind === "quiz") return <QuizRun quiz={mode.quiz} onExit={() => setMode({ kind: "list" })} />;

  return (
    <div className="page">
      <PageHead eyebrow="Study" title="Learn it, don't just read it"
        sub={`${decks.length} ${decks.length === 1 ? "deck" : "decks"} · ${cardCount} cards · ${quizzes.length} ${quizzes.length === 1 ? "quiz" : "quizzes"}`}
        actions={<><Button variant="primary" icon="plus" onClick={() => setEditDeck("new")}>New deck</Button><Button icon="plus" onClick={() => setEditQuiz("new")}>New quiz</Button></>} />

      <div className="segmented" role="tablist" aria-label="Study material">
        {([["cards", "Flashcards"], ["quizzes", "Quizzes"], ["guides", "Guides"]] as const).map(([v, l]) => (
          <button key={v} type="button" role="tab" aria-selected={tab === v} onClick={() => setTab(v)}>{l}</button>
        ))}
      </div>

      <div className="today-grid">
        <div className="today-col">
          {tab === "guides" && (
            <Glass aria-labelledby="guides-h">
              <h2 className="section-title" id="guides-h" style={{ marginBottom: 12 }}>Study guides</h2>
              {guides.length === 0 ? (
                <EmptyState title="No guides yet" actions={<a className="btn btn--primary" href={hrefFor("assistant")}>Ask the assistant for a lesson</a>}>
                  Lessons you save from the assistant (Learn, then Full lesson) appear here.
                </EmptyState>
              ) : (
                <ul className="task-list">
                  {guides.map((g) => (
                    <li key={g.id}><a className="note-item hw-row" href={hrefFor("notes", g.id)}><IconTile icon="notes" tone="teal" /><span className="hw-body"><span className="task-title">{g.title}</span><span className="task-meta">{g.subject || "Lesson"}</span></span><Icon name="chevronRight" className="hw-chev" /></a></li>
                  ))}
                </ul>
              )}
            </Glass>
          )}
          {tab === "cards" && <Glass aria-labelledby="decks-h">
            <h2 className="section-title" id="decks-h" style={{ marginBottom: 12 }}>Flashcard decks</h2>
            {decks.length === 0 ? (
              <EmptyState title="No decks yet" actions={<Button variant="primary" icon="plus" onClick={() => setEditDeck("new")}>Create a deck</Button>}>
                Write your own flashcards, then review them in a shuffled session.
              </EmptyState>
            ) : (
              <ul className="task-list">
                {decks.map((d) => (
                  <li key={d.id} className="task-row" style={{ alignItems: "center", flexWrap: "wrap" }}>
                    <div className="task-body" style={{ cursor: "default" }}>
                      <div className="task-title">{d.title}</div>
                      <div className="task-meta"><span className="chip">{d.subject}</span><span>{d.cards.length} cards · {d.cards.filter((c) => isDue(c, today)).length} due · {d.cards.filter((c) => (c.box ?? 0) >= 3).length} well known</span>{d.demo && <span className="chip chip--demo">Demo</span>}</div>
                    </div>
                    <div className="actions-row">
                      <Button size="sm" icon="edit" onClick={() => setEditDeck(d)}>Edit</Button>
                      <Button size="sm" variant="primary" disabled={!d.cards.some((c) => isDue(c, today))} onClick={() => setMode({ kind: "review", deck: d, all: false })}>Review due</Button>
                      <Button size="sm" disabled={d.cards.length === 0} onClick={() => setMode({ kind: "review", deck: d, all: true })}>Practise all</Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Glass>}

          {tab === "quizzes" && <Glass aria-labelledby="quizzes-h">
            <h2 className="section-title" id="quizzes-h" style={{ marginBottom: 12 }}>Practice quizzes</h2>
            {quizzes.length === 0 ? (
              <EmptyState title="No quizzes yet" actions={<Button variant="primary" icon="plus" onClick={() => setEditQuiz("new")}>Create a quiz</Button>}>
                Build multiple-choice questions and test yourself.
              </EmptyState>
            ) : (
              <ul className="task-list">
                {quizzes.map((q) => (
                  <li key={q.id} className="task-row" style={{ alignItems: "center", flexWrap: "wrap" }}>
                    <div className="task-body" style={{ cursor: "default" }}>
                      <div className="task-title">{q.title}</div>
                      <div className="task-meta"><span className="chip">{q.subject}</span><span>{q.questions.length} questions</span>{q.demo && <span className="chip chip--demo">Demo</span>}</div>
                    </div>
                    <div className="actions-row">
                      <Button size="sm" icon="edit" onClick={() => setEditQuiz(q)}>Edit</Button>
                      {weakQuestions(q).length > 0 && <Button size="sm" onClick={() => setMode({ kind: "quiz", quiz: { ...q, title: `${q.title} (weak spots)`, questions: weakQuestions(q) } })}>Practise {weakQuestions(q).length} weak {weakQuestions(q).length === 1 ? "spot" : "spots"}</Button>}
                      <Button size="sm" variant="primary" disabled={q.questions.length === 0} onClick={() => setMode({ kind: "quiz", quiz: q })}>Start</Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Glass>}
        </div>
        <div className="today-col">
          <Glass aria-labelledby="prog-h">
            <h2 className="section-title" id="prog-h" style={{ marginBottom: 12 }}>Your study progress</h2>
            {cardCount === 0 && sessions.length === 0 ? <p className="page-sub">Progress appears after you add cards or finish a review.</p> : (
              <div className="progress-wrap">
                <ProgressRing value={cardCount ? wellKnown / cardCount : 0} label={`${wellKnown} of ${cardCount} cards well known`} />
                <div className="progress-text"><strong>{wellKnown} of {cardCount}</strong><span className="page-sub">cards well known</span></div>
                <div className="progress-bars"><BarChart data={weekBars} label="Study sessions in the last 7 days" unit="sessions" /></div>
              </div>
            )}
          </Glass>
          <Glass aria-labelledby="qa-h">
            <h2 className="section-title" id="qa-h" style={{ marginBottom: 8 }}>Quick actions</h2>
            <ul className="qa-list">
              <li><button type="button" onClick={() => setEditQuiz("new")}><IconTile icon="tasks" tone="purple" /><span>Create quiz</span><Icon name="chevronRight" /></button></li>
              <li><button type="button" onClick={() => setEditDeck("new")}><IconTile icon="notes" tone="blue" /><span>Make flashcards</span><Icon name="chevronRight" /></button></li>
              <li><a href={hrefFor("assistant")}><IconTile icon="study" tone="teal" /><span>Study guide with AI</span><Icon name="chevronRight" /></a></li>
            </ul>
          </Glass>
          <Glass aria-labelledby="act-h">
            <h2 className="section-title" id="act-h" style={{ marginBottom: 8 }}>Recent study activity</h2>
            {recent.length === 0 ? <p className="page-sub">Finish a flashcard review or quiz and it appears here.</p> : (
              <ul className="mini-list">
                {recent.map((s) => (
                  <li key={s.id} className="upcoming-item">
                    <div className="upcoming-body"><div className="t">{s.title}</div>
                      <div className="m">{s.kind === "quiz" ? "Quiz" : "Flashcards"} · {s.correct} of {s.total} · {new Date(s.at).toLocaleDateString()}</div></div>
                  </li>
                ))}
              </ul>
            )}
          </Glass>
          <Glass tone="subtle"><p className="page-sub">Turning notes into study material with AI is planned for the assistant. For now every deck and quiz is yours to write.</p></Glass>
        </div>
      </div>
      {editDeck && <DeckForm deck={editDeck === "new" ? undefined : editDeck} onClose={() => setEditDeck(null)} />}
      {editQuiz && <QuizForm quiz={editQuiz === "new" ? undefined : editQuiz} onClose={() => setEditQuiz(null)} />}
    </div>
  );
}

/* ---------- Flashcard review ---------- */
function Review({ deck, all, today, onExit }: { deck: Deck; all: boolean; today: string; onExit: () => void }) {
  const [order] = useState(() => shuffle(all ? deck.cards : deck.cards.filter((c) => isDue(c, today))));
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState(0);
  const done = i >= order.length;

  useEffect(() => {
    if (done && order.length > 0) actions.save("sessions", { id: newId(), at: nowIso(), kind: "flashcards", title: deck.title, correct: known, total: order.length });
    // Record once when the run finishes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const answer = (got: boolean) => {
    const card = order[i];
    // Read the latest deck so edits made elsewhere are never overwritten.
    const latest = getSnapshot().decks.find((d) => d.id === deck.id);
    if (latest) {
      const box = got ? Math.min(4, (card.box ?? 0) + 1) : 0;
      actions.save("decks", { ...latest, cards: latest.cards.map((c) => (c.id === card.id ? { ...c, box, due: addDays(today, BOX_DAYS[box]) } : c)) });
    }
    if (got) setKnown((k) => k + 1);
    setFlipped(false);
    setI((n) => n + 1);
  };

  return (
    <div className="page">
      <PageHead eyebrow={all ? "Practise all" : "Review due cards"} title={deck.title} sub={done ? "Session complete" : `Card ${i + 1} of ${order.length}`} actions={<Button onClick={onExit}>Back to study</Button>} />
      <Glass className="run-card" aria-live="polite">
        {done ? (
          <>
            <div className="progress-wrap" style={{ justifyContent: "center" }}>
              <ProgressRing value={order.length ? known / order.length : 0} label={`${known} of ${order.length} known`} />
              <div className="progress-text"><strong>{known} of {order.length}</strong><span className="page-sub">cards you knew. Cards you missed come back tomorrow; ones you knew come back later.</span></div>
            </div>
          </>
        ) : (
          <>
            <p className="eyebrow">{flipped ? "Answer" : "Question"}</p>
            <p className="run-text">{flipped ? order[i].back : order[i].front}</p>
            {!flipped ? <Button variant="primary" onClick={() => setFlipped(true)}>Show answer</Button> : (
              <div className="actions-row"><Button onClick={() => answer(false)}>Need more practice</Button><Button variant="primary" onClick={() => answer(true)}>I knew it</Button></div>
            )}
          </>
        )}
      </Glass>
      {done && <div className="actions-row"><Button variant="primary" onClick={onExit}>Done</Button></div>}
    </div>
  );
}

/* ---------- Quiz run ---------- */
function QuizRun({ quiz, onExit }: { quiz: Quiz; onExit: () => void }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [correct, setCorrect] = useState(0);
  const [results, setResults] = useState<Record<string, boolean>>({});
  const total = quiz.questions.length;
  const done = i >= total;

  useEffect(() => {
    if (done) {
      actions.save("sessions", { id: newId(), at: nowIso(), kind: "quiz", title: quiz.title, correct, total });
      // Remember which questions were missed so weak spots can be practised later. Read the latest quiz so edits aren't overwritten.
      const latest = getSnapshot().quizzes.find((x) => x.id === quiz.id);
      if (latest) actions.save("quizzes", { ...latest, questions: latest.questions.map((qq) => (qq.id in results ? { ...qq, seen: (qq.seen ?? 0) + 1, missed: (qq.missed ?? 0) + (results[qq.id] ? 0 : 1) } : qq)) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const q = quiz.questions[i];
  const check = () => {
    if (picked === null) return;
    const right = picked === q.answer;
    setChecked(true);
    setResults((r) => ({ ...r, [q.id]: right }));
    if (right) { setCorrect((c) => c + 1); feedback("success"); }
  };
  const next = () => { setPicked(null); setChecked(false); setI((n) => n + 1); };

  return (
    <div className="page">
      <PageHead eyebrow="Quiz" title={quiz.title} sub={done ? "Quiz complete" : `Question ${i + 1} of ${total}`} actions={<Button onClick={onExit}>Back to study</Button>} />
      <Glass className="run-card">
        {done ? (
          <>
            <div className="progress-wrap" style={{ justifyContent: "center" }}>
              <ProgressRing value={total ? correct / total : 0} label={`${correct} of ${total} correct`} />
              <div className="progress-text"><strong>{correct} of {total}</strong><span className="page-sub">correct</span></div>
            </div>
            <div className="actions-row"><Button variant="primary" onClick={onExit}>Done</Button></div>
          </>
        ) : (
          <fieldset style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 12 }}>
            <legend className="run-text">{q.prompt}</legend>
            {q.options.map((o, idx) => {
              const state = checked ? (idx === q.answer ? "right" : idx === picked ? "wrong" : "") : "";
              return (
                <label key={idx} className="quiz-opt" data-state={state}>
                  <input type="radio" name="opt" checked={picked === idx} disabled={checked} onChange={() => setPicked(idx)} />
                  <span>{o}{checked && idx === q.answer && <strong> · correct answer</strong>}{checked && idx === picked && idx !== q.answer && <strong> · your answer</strong>}</span>
                </label>
              );
            })}
            <div className="actions-row">
              {!checked ? <Button variant="primary" disabled={picked === null} onClick={check}>Check answer</Button> : <Button variant="primary" onClick={next}>{i + 1 === total ? "See results" : "Next question"}</Button>}
            </div>
          </fieldset>
        )}
      </Glass>
    </div>
  );
}

/* ---------- Editors ---------- */
function DeckForm({ deck, onClose }: { deck?: Deck; onClose: () => void }) {
  const [title, setTitle] = useState(deck?.title ?? "");
  const [subject, setSubject] = useState<Subject>(deck?.subject ?? "Other");
  const [cards, setCards] = useState(deck?.cards.length ? deck.cards : [{ id: newId(), front: "", back: "" }]);
  const [error, setError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const filled = cards.filter((c) => c.front.trim() && c.back.trim());
    if (!title.trim()) { setError("Give the deck a title."); return; }
    if (filled.length === 0) { setError("Add at least one card with both a front and a back."); return; }
    actions.save("decks", { id: deck?.id ?? newId(), title: title.trim(), subject, cards: filled, createdAt: deck?.createdAt ?? nowIso(), ...(deck?.demo ? { demo: true } : {}) });
    onClose();
  };
  const set = (id: string, k: "front" | "back", v: string) => setCards((cs) => cs.map((c) => (c.id === id ? { ...c, [k]: v } : c)));

  return (
    <Dialog title={deck ? "Edit deck" : "New deck"} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="form-grid">
          <TextField label="Title" value={title} onChange={(e) => setTitle(e.target.value)} autoComplete="off" />
          <SelectField label="Subject" value={subject} onChange={(e) => setSubject(e.target.value as Subject)}>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</SelectField>
          <div className="span-2 mini-list">
            {cards.map((c, n) => (
              <div key={c.id} className="card-row">
                <input className="input" aria-label={`Card ${n + 1} front`} placeholder="Front" value={c.front} onChange={(e) => set(c.id, "front", e.target.value)} />
                <input className="input" aria-label={`Card ${n + 1} back`} placeholder="Back" value={c.back} onChange={(e) => set(c.id, "back", e.target.value)} />
                <Button size="sm" variant="ghost" aria-label={`Remove card ${n + 1}`} onClick={() => setCards((cs) => cs.filter((x) => x.id !== c.id))}>Remove</Button>
              </div>
            ))}
            <Button icon="plus" onClick={() => setCards((cs) => [...cs, { id: newId(), front: "", back: "" }])}>Add card</Button>
          </div>
        </div>
        {error && <p className="field-error" role="alert" style={{ marginTop: 8 }}>{error}</p>}
        <div className="dialog-actions">
          {deck && <ConfirmButton className="spacer" label="Delete" onConfirm={() => { actions.remove("decks", deck.id); onClose(); }} />}
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit">{deck ? "Save changes" : "Create deck"}</Button>
        </div>
      </form>
    </Dialog>
  );
}

interface QDraft { id: string; prompt: string; options: string[]; answer: number }
const blankQ = (): QDraft => ({ id: newId(), prompt: "", options: ["", "", ""], answer: 0 });

function QuizForm({ quiz, onClose }: { quiz?: Quiz; onClose: () => void }) {
  const [title, setTitle] = useState(quiz?.title ?? "");
  const [subject, setSubject] = useState<Subject>(quiz?.subject ?? "Other");
  const [qs, setQs] = useState<QDraft[]>(quiz?.questions.length ? quiz.questions.map((q) => ({ ...q })) : [blankQ()]);
  const [error, setError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { setError("Give the quiz a title."); return; }
    const out = [];
    for (const [n, q] of qs.entries()) {
      if (!q.prompt.trim() && q.options.every((o) => !o.trim())) continue;
      const opts = q.options.map((o, idx) => ({ o: o.trim(), idx })).filter((x) => x.o);
      const ans = opts.findIndex((x) => x.idx === q.answer);
      if (!q.prompt.trim()) { setError(`Question ${n + 1} needs text.`); return; }
      if (opts.length < 2) { setError(`Question ${n + 1} needs at least two answers.`); return; }
      if (ans < 0) { setError(`Question ${n + 1}: choose a correct answer that is filled in.`); return; }
      out.push({ id: q.id, prompt: q.prompt.trim(), options: opts.map((x) => x.o), answer: ans });
    }
    if (out.length === 0) { setError("Add at least one question."); return; }
    actions.save("quizzes", { id: quiz?.id ?? newId(), title: title.trim(), subject, questions: out, createdAt: quiz?.createdAt ?? nowIso(), ...(quiz?.demo ? { demo: true } : {}) });
    onClose();
  };
  const upd = (id: string, f: (q: QDraft) => QDraft) => setQs((x) => x.map((q) => (q.id === id ? f(q) : q)));

  return (
    <Dialog title={quiz ? "Edit quiz" : "New quiz"} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="form-grid">
          <TextField label="Title" value={title} onChange={(e) => setTitle(e.target.value)} autoComplete="off" />
          <SelectField label="Subject" value={subject} onChange={(e) => setSubject(e.target.value as Subject)}>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</SelectField>
          {qs.map((q, n) => (
            <fieldset key={q.id} className="span-2 q-block">
              <legend className="field-label">Question {n + 1}</legend>
              <input className="input" aria-label={`Question ${n + 1} text`} placeholder="Question" value={q.prompt} onChange={(e) => upd(q.id, (x) => ({ ...x, prompt: e.target.value }))} />
              {q.options.map((o, idx) => (
                <div key={idx} className="opt-row">
                  <input type="radio" name={`ans-${q.id}`} aria-label={`Mark answer ${idx + 1} as correct for question ${n + 1}`} checked={q.answer === idx} onChange={() => upd(q.id, (x) => ({ ...x, answer: idx }))} />
                  <input className="input" aria-label={`Question ${n + 1} answer ${idx + 1}`} placeholder={`Answer ${idx + 1}`} value={o}
                    onChange={(e) => upd(q.id, (x) => ({ ...x, options: x.options.map((y, k) => (k === idx ? e.target.value : y)) }))} />
                </div>
              ))}
              <div className="actions-row" style={{ justifyContent: "flex-start" }}>
                {q.options.length < 4 && <Button size="sm" onClick={() => upd(q.id, (x) => ({ ...x, options: [...x.options, ""] }))}>Add answer</Button>}
                {qs.length > 1 && <Button size="sm" variant="ghost" onClick={() => setQs((x) => x.filter((y) => y.id !== q.id))}>Remove question</Button>}
              </div>
            </fieldset>
          ))}
          <div className="span-2"><Button icon="plus" onClick={() => setQs((x) => [...x, blankQ()])}>Add question</Button></div>
        </div>
        {error && <p className="field-error" role="alert" style={{ marginTop: 8 }}>{error}</p>}
        <div className="dialog-actions">
          {quiz && <ConfirmButton className="spacer" label="Delete" onConfirm={() => { actions.remove("quizzes", quiz.id); onClose(); }} />}
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit">{quiz ? "Save changes" : "Create quiz"}</Button>
        </div>
      </form>
    </Dialog>
  );
}

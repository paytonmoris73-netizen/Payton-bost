import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore, useAllSubjects } from "../store";
import { Icon } from "../components/Icon";
import { EmptyState } from "../components/EmptyState";
import { QUESTION_BANK, subjectName } from "../data";
import { generateQuizFromText, shuffle } from "../textTools";
import { fmtDateTime, pct } from "../lib";

const COUNTS = [5, 10, 15, 20, 25];

export default function ExamSimulator() {
  const nav = useNavigate();
  const subjects = useAllSubjects();
  const quizResults = useStore((s) => s.quizResults);

  const [source, setSource] = useState<"topics" | "material">("topics");
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [material, setMaterial] = useState("");
  const [count, setCount] = useState(10);
  const [timed, setTimed] = useState(true);
  const [minutesPerQuestion, setMinutesPerQuestion] = useState(1.5);
  const [error, setError] = useState<string | null>(null);

  function toggleSubject(id: string) {
    setSelectedSubjects((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  }

  const pastExams = useMemo(() => [...quizResults].filter((r) => r.mode === "exam").sort((a, b) => b.at - a.at).slice(0, 8), [quizResults]);

  function start() {
    setError(null);
    let questions;
    let subjectId: string | null = selectedSubjects.length === 1 ? selectedSubjects[0] : null;
    let topicLabel: string;

    if (source === "material") {
      if (material.trim().length < 60) {
        setError("Paste at least a few sentences of material to build an exam from it.");
        return;
      }
      topicLabel = "Practice Exam (your material)";
      questions = generateQuizFromText(material, subjectId, topicLabel, count);
      if (questions.length === 0) {
        setError("Couldn't pull enough real questions from that text — try pasting more material.");
        return;
      }
    } else {
      if (selectedSubjects.length === 0) {
        setError("Pick at least one subject, or switch to uploading material.");
        return;
      }
      const pool = QUESTION_BANK.filter((q) => selectedSubjects.includes(q.subjectId ?? ""));
      questions = shuffle(pool).slice(0, count);
      if (questions.length === 0) {
        setError("Not enough built-in questions for that selection yet — try another subject or paste your own material.");
        return;
      }
      topicLabel = selectedSubjects.length === 1 ? subjectName(subjectId, subjects) + " Exam" : `Mixed Exam (${selectedSubjects.length} subjects)`;
    }

    nav("/quizzes/play", {
      state: {
        questions,
        topic: topicLabel,
        subjectId,
        examMode: true,
        timerMinutes: timed ? Math.round(questions.length * minutesPerQuestion * 10) / 10 : undefined,
      },
    });
  }

  return (
    <div className="flex flex-col gap-5 px-4 pb-6 pt-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">Exam Simulator</h1>
        <p className="text-sm text-ink-soft">Build a real practice exam from your subjects or your own material — timed or untimed.</p>
      </div>

      <div className="flex gap-1.5">
        <button onClick={() => setSource("topics")} className={source === "topics" ? "chip-active" : "chip"}>From subjects</button>
        <button onClick={() => setSource("material")} className={source === "material" ? "chip-active" : "chip"}>From my material</button>
      </div>

      <div className="card flex flex-col gap-3 p-4">
        {source === "topics" ? (
          <div className="flex flex-wrap gap-1.5">
            {subjects.map((s) => (
              <button key={s.id} onClick={() => toggleSubject(s.id)} className={selectedSubjects.includes(s.id) ? "chip-active" : "chip"}>
                {s.emoji} {s.name}
              </button>
            ))}
          </div>
        ) : (
          <textarea
            className="textarea"
            rows={6}
            placeholder="Paste a chapter, your notes, or any source text — the exam is built only from what's here."
            value={material}
            onChange={(e) => setMaterial(e.target.value)}
          />
        )}

        <div>
          <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-faint">Questions</p>
          <div className="flex gap-1.5">
            {COUNTS.map((c) => (
              <button key={c} onClick={() => setCount(c)} className={count === c ? "chip-active" : "chip"}>{c}</button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wide text-ink-faint">Timed</p>
          <button onClick={() => setTimed((v) => !v)} className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${timed ? "bg-accent" : "bg-line"}`} aria-pressed={timed}>
            <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${timed ? "translate-x-5" : "translate-x-0.5"}`} />
          </button>
        </div>
        {timed && (
          <div className="flex items-center gap-2 text-sm text-ink-soft">
            <span>Minutes per question:</span>
            {[1, 1.5, 2, 3].map((m) => (
              <button key={m} onClick={() => setMinutesPerQuestion(m)} className={minutesPerQuestion === m ? "chip-active" : "chip"}>{m}</button>
            ))}
            <span className="ml-auto text-xs font-semibold text-ink-faint">≈ {Math.round(count * minutesPerQuestion)} min total</span>
          </div>
        )}

        {error && <p className="text-sm text-red">{error}</p>}
        <button className="btn-primary w-full justify-center" onClick={start}>
          <Icon name="list" size={18} /> Start exam
        </button>
      </div>

      <div>
        <h2 className="mb-2 font-display text-base font-bold text-ink">Past exams</h2>
        {pastExams.length === 0 ? (
          <EmptyState icon="list" title="No exams yet" body="Build your first practice exam above — results and review recommendations will show up here." />
        ) : (
          <div className="card divide-y divide-line">
            {pastExams.map((r) => {
              const correct = r.attempts.filter((a) => a.correct).length;
              return (
                <div key={r.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-xs font-bold text-accent-dark">{pct(correct, r.attempts.length)}%</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-ink">{r.topic}</span>
                    <span className="block text-xs text-ink-faint">{fmtDateTime(r.at)} · {correct}/{r.attempts.length} correct</span>
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useStore } from "../store";
import { Icon } from "../components/Icon";
import { notify } from "../components/Toast";
import { detectAndSolve, type SolveResult } from "../mathSolver";
import { generateQuizFromText } from "../textTools";

type Action = "explain" | "hint" | "step" | "solution" | "similar" | "quiz";

export default function ScanResult() {
  const nav = useNavigate();
  const location = useLocation();
  const state = (location.state ?? {}) as { problemText?: string; imageDataUrl?: string };
  const [text, setText] = useState(state.problemText ?? "");
  const [revealedSteps, setRevealedSteps] = useState(0);
  const [action, setAction] = useState<Action | null>(null);

  const createConversation = useStore((s) => s.createConversation);
  const addMessage = useStore((s) => s.addMessage);
  const addNote = useStore((s) => s.addNote);
  const logStudySession = useStore((s) => s.logStudySession);

  const result: SolveResult | { kind: "unsupported"; input: string } = useMemo(() => detectAndSolve(text), [text]);
  const solvable = result.kind !== "unsupported";

  function run(a: Action) {
    setAction(a);
    if (a === "step" || a === "hint") setRevealedSteps(1);
    if (a === "solution" && solvable) setRevealedSteps((result as SolveResult).steps.length);
    logStudySession({ subjectId: null, topic: "Scanned problem", minutes: 3, kind: "scan" });
  }

  function openInTutor() {
    const id = createConversation(null, "Scanned problem");
    addMessage(id, { role: "user", text });
    nav(`/learn/${id}`);
  }

  function saveToNotes() {
    addNote({ title: text.slice(0, 40) || "Scanned problem", subjectId: null, body: text, sourceImage: state.imageDataUrl });
    notify("Saved to Notes.", "success");
  }

  function quizMe() {
    const questions = generateQuizFromText(text, null, "Scanned problem", 3);
    if (questions.length === 0) {
      notify("Not enough text here to build a quiz — try Explain instead.", "info");
      return;
    }
    nav("/quizzes/play", { state: { questions, topic: "Scanned problem", subjectId: null } });
  }

  return (
    <div className="flex flex-col gap-5 px-4 pb-6 pt-6">
      <button className="flex w-fit items-center gap-1.5 text-sm font-semibold text-ink-soft" onClick={() => nav(-1)}>
        <Icon name="arrow-left" size={16} /> Back
      </button>

      <div className="card p-4">
        <div className="mb-2 flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-green-soft text-green">
            <Icon name="check" size={14} />
          </span>
          <h1 className="font-display font-bold text-ink">You got it!</h1>
        </div>
        <textarea className="textarea min-h-20 bg-transparent px-0" value={text} onChange={(e) => setText(e.target.value)} />
      </div>

      {!action && (
        <div className="grid grid-cols-2 gap-2.5">
          <ActionButton icon="sparkle" label="Help me understand" onClick={() => run("explain")} />
          <ActionButton icon="bulb" label="Give me a hint" onClick={() => run("hint")} />
          <ActionButton icon="list" label="Walk me through it" onClick={() => run("step")} />
          <ActionButton icon="check" label="Show the solution" onClick={() => run("solution")} />
          <ActionButton icon="refresh" label="Similar problem" onClick={() => run("similar")} />
          <ActionButton icon="quiz" label="Quiz me after" onClick={quizMe} />
        </div>
      )}

      {action && (
        <div className="card flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-ink">{labelFor(action)}</h2>
            <button className="text-xs font-semibold text-ink-faint" onClick={() => setAction(null)}>
              Change
            </button>
          </div>

          {!solvable ? (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-ink-soft">
                This one's outside what I can solve offline (I handle arithmetic, linear equations and quadratics directly). Open it in the AI Tutor for full help, or add it to your notes.
              </p>
              <div className="flex gap-2">
                <button className="btn-primary flex-1" onClick={openInTutor}>
                  Open in AI Tutor
                </button>
                <button className="btn-secondary" onClick={saveToNotes}>
                  Save to Notes
                </button>
              </div>
            </div>
          ) : action === "similar" ? (
            <SimilarProblem original={text} />
          ) : (
            <>
              <div className="space-y-3">
                {(result as SolveResult).steps.slice(0, revealedSteps || 1).map((s, i) => (
                  <div key={i} className="flex gap-3">
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent-soft text-xs font-bold text-accent-dark">{i + 1}</span>
                    <div>
                      <p className="text-sm text-ink">{s.text}</p>
                      <p className="font-mono text-sm font-semibold text-accent-dark">{s.math}</p>
                    </div>
                  </div>
                ))}
              </div>
              {revealedSteps < (result as SolveResult).steps.length ? (
                <button className="btn-secondary" onClick={() => setRevealedSteps((n) => n + 1)}>
                  {action === "hint" ? "Another hint" : "Next step"}
                </button>
              ) : (
                <div className="card-flat p-3 text-center font-display font-bold text-ink">Key takeaway: {(result as SolveResult).answer}</div>
              )}
              <button className="btn-primary" onClick={() => run("similar")}>
                Try a similar problem
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function labelFor(a: Action): string {
  return { explain: "Explanation", hint: "Hint", step: "Step-by-Step", solution: "Solution", similar: "Similar Problem", quiz: "Quiz" }[a];
}

function ActionButton({ icon, label, onClick }: { icon: Parameters<typeof Icon>[0]["name"]; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="card press flex flex-col items-center gap-2 px-3 py-5 text-center">
      <Icon name={icon} size={20} className="text-accent-dark" />
      <span className="text-xs font-semibold text-ink">{label}</span>
    </button>
  );
}

function SimilarProblem({ original }: { original: string }) {
  const [solved, setSolved] = useState(false);
  const varied = useMemo(() => original.replace(/\d+/g, (n) => String(Math.max(1, parseInt(n, 10) + (Math.random() > 0.5 ? 2 : -2)))), [original]);
  const result = useMemo(() => detectAndSolve(varied), [varied]);
  return (
    <div className="flex flex-col gap-3">
      <p className="font-mono text-sm font-semibold text-ink">{varied}</p>
      {!solved ? (
        <button className="btn-secondary" onClick={() => setSolved(true)}>
          Check my answer
        </button>
      ) : result.kind !== "unsupported" ? (
        <p className="text-sm text-ink-soft">Answer: <span className="font-semibold text-ink">{result.answer}</span></p>
      ) : (
        <p className="text-sm text-ink-soft">Work through it the same way as before.</p>
      )}
    </div>
  );
}

import { useState } from "react";
import { useStore } from "../store";
import { SUBJECTS, GRADES } from "../data";
import { Logo } from "../components/Logo";
import { Icon } from "../components/Icon";
import type { ExplanationStyle } from "../types";

const STYLES: { id: ExplanationStyle; label: string; hint: string }[] = [
  { id: "simple", label: "Simple", hint: "Short, plain-language explanations" },
  { id: "example", label: "Examples", hint: "Learn by seeing it applied" },
  { id: "step", label: "Step-by-step", hint: "Break everything into stages" },
  { id: "visual", label: "Visual", hint: "Diagrams and mental pictures" },
  { id: "detailed", label: "Detailed", hint: "The full reasoning, every time" },
];

const INTRO = [
  { title: "Meet your personal AI tutor.", body: "Ask questions in plain language and get explanations built for how you learn." },
  { title: "Learn at your own pace.", body: "Hints before answers, step-by-step walkthroughs, and a tutor that adapts difficulty to you." },
  { title: "Turn notes into quizzes.", body: "Paste or scan your notes — Nook builds flashcards, quizzes and study guides from them." },
  { title: "Scan homework and understand it.", body: "Point your camera at a problem and work through it instead of just copying an answer." },
  { title: "Build better study habits.", body: "A planner, streaks and a mistake library that turns errors into practice." },
];

export default function Onboarding() {
  const [step, setStep] = useState(0); // 0..4 intro, 5 form
  const complete = useStore((s) => s.completeOnboarding);
  const [name, setName] = useState("");
  const [grade, setGrade] = useState(GRADES[3]);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [hardest, setHardest] = useState<string | null>(null);
  const [style, setStyle] = useState<ExplanationStyle>("simple");

  const totalSteps = INTRO.length + 1;

  if (step < INTRO.length) {
    const s = INTRO[step];
    return (
      <div className="flex min-h-dvh flex-col items-center justify-between bg-bg px-6 py-10 text-center">
        <div />
        <div className="flex flex-col items-center gap-6">
          <Logo size={56} withWordmark={false} />
          <div>
            <h1 className="font-display text-2xl font-bold text-ink">{s.title}</h1>
            <p className="mx-auto mt-3 max-w-xs text-ink-soft">{s.body}</p>
          </div>
        </div>
        <div className="flex w-full max-w-xs flex-col items-center gap-5">
          <div className="flex gap-1.5">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all ${i === step ? "w-6 bg-accent" : "w-1.5 bg-line"}`} />
            ))}
          </div>
          <button className="btn-primary w-full" onClick={() => setStep(step + 1)}>
            {step === INTRO.length - 1 ? "Get started" : "Next"}
          </button>
          {step < INTRO.length - 1 && (
            <button className="text-sm font-semibold text-ink-faint" onClick={() => setStep(INTRO.length)}>
              Skip
            </button>
          )}
        </div>
      </div>
    );
  }

  const formStep = step - INTRO.length; // 0: name/grade, 1: subjects, 2: hardest, 3: style

  return (
    <div className="flex min-h-dvh flex-col bg-bg px-6 py-8">
      <div className="mb-6 flex items-center gap-3">
        <Logo size={32} withWordmark={false} />
        <div className="flex flex-1 gap-1.5">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= formStep ? "bg-accent" : "bg-line"}`} />
          ))}
        </div>
      </div>

      {formStep === 0 && (
        <div className="flex flex-1 flex-col gap-5 animate-fade-up">
          <h1 className="font-display text-2xl font-bold text-ink">What should we call you?</h1>
          <input className="input" placeholder="Your first name" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          <h2 className="mt-2 font-display text-lg font-bold text-ink">What grade are you in?</h2>
          <div className="grid grid-cols-2 gap-2">
            {GRADES.map((g) => (
              <button key={g} onClick={() => setGrade(g)} className={grade === g ? "chip-active justify-center py-2.5" : "chip justify-center py-2.5"}>
                {g}
              </button>
            ))}
          </div>
        </div>
      )}

      {formStep === 1 && (
        <div className="flex flex-1 flex-col gap-4 animate-fade-up">
          <h1 className="font-display text-2xl font-bold text-ink">What subjects do you study?</h1>
          <p className="text-sm text-ink-soft">Pick as many as you like — you can change these later.</p>
          <div className="flex flex-wrap gap-2">
            {SUBJECTS.map((s) => {
              const active = subjects.includes(s.id);
              return (
                <button
                  key={s.id}
                  onClick={() => setSubjects((prev) => (active ? prev.filter((x) => x !== s.id) : [...prev, s.id]))}
                  className={active ? "chip-active" : "chip"}
                >
                  {s.emoji} {s.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {formStep === 2 && (
        <div className="flex flex-1 flex-col gap-4 animate-fade-up">
          <h1 className="font-display text-2xl font-bold text-ink">Which is hardest right now?</h1>
          <p className="text-sm text-ink-soft">We'll check in on this one a bit more often.</p>
          <div className="flex flex-wrap gap-2">
            {SUBJECTS.filter((s) => subjects.includes(s.id)).map((s) => (
              <button key={s.id} onClick={() => setHardest(s.id)} className={hardest === s.id ? "chip-active" : "chip"}>
                {s.emoji} {s.name}
              </button>
            ))}
            <button onClick={() => setHardest(null)} className={hardest === null ? "chip-active" : "chip"}>
              None in particular
            </button>
          </div>
        </div>
      )}

      {formStep === 3 && (
        <div className="flex flex-1 flex-col gap-4 animate-fade-up">
          <h1 className="font-display text-2xl font-bold text-ink">How do you like things explained?</h1>
          <div className="flex flex-col gap-2.5">
            {STYLES.map((o) => (
              <button
                key={o.id}
                onClick={() => setStyle(o.id)}
                className={`card flex items-center justify-between px-4 py-3.5 text-left ${style === o.id ? "border-accent" : ""}`}
              >
                <span>
                  <span className="block font-semibold text-ink">{o.label}</span>
                  <span className="block text-xs text-ink-soft">{o.hint}</span>
                </span>
                {style === o.id && <Icon name="check" size={18} className="text-accent-dark" />}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-6 flex gap-3">
        {formStep > 0 && (
          <button className="btn-secondary" onClick={() => setStep(step - 1)}>
            <Icon name="arrow-left" size={16} /> Back
          </button>
        )}
        <button
          className="btn-primary flex-1"
          disabled={formStep === 1 && subjects.length === 0}
          onClick={() => {
            if (formStep < 3) setStep(step + 1);
            else complete({ name: name.trim(), grade, subjects, hardestSubject: hardest, explanationStyle: style });
          }}
        >
          {formStep === 3 ? "Start learning" : "Continue"}
        </button>
      </div>
    </div>
  );
}

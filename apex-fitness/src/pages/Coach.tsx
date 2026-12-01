import { memo, useEffect, useMemo, useRef, useState } from "react";
import Icon from "../components/Icon";
import Modal from "../components/Modal";
import { askCoach, buildContext } from "../coach";
import RoutineModal from "../components/RoutineModal";
import { EXERCISE_LIBRARY } from "../data";
import { describeAlternatives, describeWorkout, alternativesFor, explainExercise, generateWorkout, parseIntent } from "../lunarAi";
import { ExerciseModal } from "./ExerciseLibrary";
import { allWorkouts, useApp, useNav } from "../store";
import { confirmAsk, useUi } from "../ui";

const SUGGESTIONS = [
  "Build me a 20 minute workout",
  "How do I do push-ups?",
  "Easier version of pull-ups",
  "What should I train today?",
  "How's my nutrition looking?",
  "How is my progress?",
  "I'm tired and unmotivated",
  "How do I recover faster?",
];

export default function Coach() {
  const chat = useApp((s) => s.coachChat);
  const name = useApp((s) => s.name);
  const addMsg = useApp((s) => s.addCoachMsg);
  const clear = useApp((s) => s.clearCoach);
  const startSession = useNav((s) => s.startSession);
  const custom = useApp((s) => s.customWorkouts);
  const catalog = useMemo(() => [...custom, ...allWorkouts().filter((w) => !w.custom)], [custom]);

  // Draft survives tab switches (the Coach screen unmounts when you leave it).
  const text = useUi((s) => s.coachDraft);
  const setText = (v: string) => useUi.getState().set({ coachDraft: v });
  const [busy, setBusy] = useState(false);
  const [building, setBuilding] = useState(false);
  const [picking, setPicking] = useState(false);
  const [guide, setGuide] = useState<string | null>(null);
  const addCustom = useApp((s) => s.addCustomWorkout);
  const endRef = useRef<HTMLDivElement>(null);

  // Only messages that arrive while this screen is open animate in; history appears instantly.
  const initial = useRef(new Set(chat.map((m) => m.id)));
  const first = useRef(true);
  useEffect(() => {
    // Jump on arrival (no long animated scroll through history); glide for new messages.
    endRef.current?.scrollIntoView({ behavior: first.current ? "auto" : "smooth", block: "end" });
    first.current = false;
  }, [chat.length, busy]);

  const send = async (raw: string, retry = false) => {
    const content = raw.trim().slice(0, 1000);
    if (!content || busy) return;
    if (!retry) {
      setText("");
      addMsg({ role: "user", content });

      // Lunar tools answer from the exercise library directly, so they work offline and stay accurate.
      const intent = parseIntent(content);
      if (intent) {
        if (intent.kind === "explain") addMsg({ role: "assistant", content: explainExercise(intent.exercise), source: "tool" });
        else if (intent.kind === "alternatives") addMsg({ role: "assistant", content: describeAlternatives(alternativesFor(intent.exercise)), source: "tool" });
        else {
          const w = generateWorkout(intent.req);
          if (!w) addMsg({ role: "assistant", content: "Nothing in the library fits that combination. Try more equipment or a different focus.", source: "tool" });
          else {
            addCustom(w);
            addMsg({ role: "assistant", content: describeWorkout(w), source: "tool" });
          }
        }
        return;
      }
    }
    setBusy(true);
    try {
      // Read the latest history from the store so the new message is included.
      const history = useApp.getState().coachChat;
      const reply = await askCoach(history, buildContext());
      addMsg({ role: "assistant", content: reply.text, source: reply.source });
    } finally {
      setBusy(false);
    }
  };

  const retryLast = (h: typeof chat) => {
    const lastUser = [...h].reverse().find((x) => x.role === "user");
    if (lastUser) void send(lastUser.content, true);
  };

  return (
    <div className="animate-fade-up pt-safe flex min-h-[calc(100dvh-var(--nav-h)-1.6rem)] flex-col px-6">
      <header className="mb-6 flex items-end gap-3">
        <div className="flex-1">
          <h1 className="display text-[40px]">Coach</h1>
          <p className="eyebrow mt-1">Lunar AI</p>
        </div>
        {chat.length > 0 && (
          <button
            onClick={async () => (await confirmAsk({ title: "Clear this conversation?", confirm: "Clear", danger: true })) && clear()}
            className="p-2 text-xs text-white/40 underline"
          >
            Clear
          </button>
        )}
      </header>

      <div className="mb-4 grid grid-cols-2 gap-3">
        <button onClick={() => setBuilding(true)} className="card flex items-center gap-2.5 p-3 text-left text-sm">
          <Icon name="sparkle" size={18} className="text-luna" /> Build a routine
        </button>
        <button onClick={() => setPicking(true)} className="card flex items-center gap-2.5 p-3 text-left text-sm">
          <Icon name="target" size={18} className="text-luna" /> Explain an exercise
        </button>
      </div>

      <div className="flex-1 space-y-3 pb-4" aria-live="polite">
        {chat.length === 0 && (
          <div className="card p-4 text-sm text-white/70">
            Good to see you, {name}. I have your sessions, meals and measurements to hand. Ask about what to train, how to eat around it, or how
            your progress is tracking.
          </div>
        )}

        {chat.map((m, i) => (
          <Message key={m.id} fresh={!initial.current.has(m.id)} m={m} catalog={catalog} startSession={startSession} onRetry={(m.source === "error" || m.source === "local") && m.role === "assistant" && i === chat.length - 1 && !busy ? () => retryLast(chat) : undefined} />
        ))}

        {busy && (
          <div className="flex items-start">
            <div className="card flex gap-1 rounded-2xl rounded-bl-md px-4 py-3" role="status" aria-label="Coach is typing">
              {[0, 150, 300].map((d) => (
                <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/50" style={{ animationDelay: `${d}ms` }} />
              ))}
            </div>
          </div>
        )}
        <div ref={endRef} style={{ scrollMarginBottom: "calc(var(--nav-h) + 10.5rem)" }} />
      </div>

      <div className="glass-bar sticky bottom-[calc(env(safe-area-inset-bottom)+var(--nav-h))] z-10 -mx-6 !border-x-0 !border-b-0 px-6 pb-3 pt-3">
        <div className="no-scrollbar -mx-6 mb-2.5 flex gap-2 overflow-x-auto px-6">
          {SUGGESTIONS.map((s) => (
            <button key={s} onClick={() => send(s)} disabled={busy} className="chip shrink-0 bg-ink-2 text-white/70 disabled:opacity-40">
              {s}
            </button>
          ))}
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            send(text);
          }}
        >
          <input
            className="input"
            placeholder="Ask your coach…"
            value={text}
            maxLength={1000}
            onChange={(e) => setText(e.target.value)}
            aria-label="Message your coach"
          />
          <button type="submit" disabled={busy || !text.trim()} aria-label="Send" className="btn-primary px-4 disabled:opacity-40">
            <Icon name="send" size={18} />
          </button>
        </form>
        <p className="mt-2 text-center text-[10px] text-white/30">General fitness guidance, not medical advice.</p>
      </div>
      {building && <RoutineModal onClose={() => setBuilding(false)} />}
      {picking && <PickerModal onClose={() => setPicking(false)} onPick={(n) => { setPicking(false); setGuide(n); }} />}
      {guide && <ExerciseModal name={guide} onClose={() => setGuide(null)} />}
    </div>
  );
}

interface MsgProps {
  m: ReturnType<typeof useApp.getState>["coachChat"][number];
  catalog: ReturnType<typeof allWorkouts>;
  startSession: (id: string) => void;
  onRetry?: () => void;
  fresh: boolean;
}

/** One chat bubble. Memoised: appending a message doesn't re-render (or re-scan the catalogue for) earlier ones. */
const Message = memo(function Message({ m, catalog, startSession, onRetry, fresh }: MsgProps) {
  const suggested = useMemo(
    () => (m.role === "assistant" ? catalog.filter((w) => m.content.toLowerCase().includes(w.name.toLowerCase())).slice(0, 2) : []),
    [m, catalog],
  );
  return (
    <div className={`${fresh ? "msg-in" : ""} flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}>
      <div
        className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
          m.role === "user"
            ? "rounded-br-md bg-[#f3eee6] text-[#0b0a0f]"
            : m.source === "error"
              ? "rounded-bl-md border border-red-500/30 bg-red-500/10 text-red-200"
              : "card rounded-bl-md"
        }`}
      >
        {m.content}
      </div>
      {onRetry && (
        <button onClick={onRetry} className="mt-1.5 flex items-center gap-1 p-1 text-xs font-medium text-luna-light underline">
          Retry
        </button>
      )}
      {m.role === "assistant" && m.source === "tool" && <span className="mt-1.5 text-[10px] uppercase tracking-[0.14em] text-white/30">Lunar tools</span>}
      {m.role === "assistant" && m.source === "local" && <span className="mt-1.5 text-[10px] uppercase tracking-[0.14em] text-white/30">Offline coach</span>}
      {suggested.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {suggested.map((w) => (
            <button key={w.id} onClick={() => startSession(w.id)} className="chip flex items-center gap-1.5 bg-ink-2 !border-white/20 text-white/85">
              <Icon name="play" size={10} /> Start {w.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
});

function PickerModal({ onClose, onPick }: { onClose: () => void; onPick: (name: string) => void }) {
  const [q, setQ] = useState("");
  const list = EXERCISE_LIBRARY.filter((e) => e.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Modal title="Which exercise?" onClose={onClose}>
      <input id="pick-search" className="input mb-3" placeholder="Search exercises" aria-label="Search exercises" value={q} onChange={(e) => setQ(e.target.value)} />
      <ul className="space-y-2">
        {list.map((e) => (
          <li key={e.name}>
            <button onClick={() => onPick(e.name)} className="card flex w-full items-center justify-between p-3 text-left text-sm">
              {e.name}
              <span className="text-xs text-white/40">{e.group}</span>
            </button>
          </li>
        ))}
        {list.length === 0 && <li className="text-sm text-white/45">No exercises match.</li>}
      </ul>
    </Modal>
  );
}

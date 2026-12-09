import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useStore, useAllSubjects } from "../store";
import { Icon } from "../components/Icon";
import { Modal } from "../components/Modal";
import { notify } from "../components/Toast";
import { subjectEmoji, subjectName } from "../data";
import { localTutorReply, tryAnotherWay } from "../tutorEngine";
import { callTutorApi, type TutorApiMessage } from "../api";
import { isPremium, FREE_LIMITS } from "../premium";
import { speak, stopSpeech, speechSupported, recognitionSupported, createRecognizer } from "../speech";
import { renderInline } from "../markdown";
import type { ChatMessage, QuizQuestion, TeachingPersonality, TutorMode } from "../types";

const QUICK_ACTIONS: { mode: TutorMode; label: string; icon: "bulb" | "list" | "quiz" | "sparkle" | "zap" | "layers" | "edit" | "code" }[] = [
  { mode: "explain", label: "Explain", icon: "sparkle" },
  { mode: "hint", label: "Hint", icon: "bulb" },
  { mode: "step", label: "Step-by-step", icon: "list" },
  { mode: "quiz", label: "Quiz me", icon: "quiz" },
  { mode: "teach", label: "Teach me", icon: "layers" },
  { mode: "simplify", label: "Simplify", icon: "zap" },
  { mode: "example", label: "Example", icon: "sparkle" },
  { mode: "write", label: "Writing help", icon: "edit" },
  { mode: "code", label: "Code help", icon: "code" },
];

const SLASH_COMMANDS: Partial<Record<string, TutorMode>> = {
  quiz: "quiz",
  hint: "hint",
  step: "step",
  simplify: "simplify",
  example: "example",
  teach: "teach",
  explain: "explain",
  socratic: "socratic",
  write: "write",
  code: "code",
};

const PERSONALITIES: { id: TeachingPersonality; label: string }[] = [
  { id: "simple", label: "Simple Teacher" },
  { id: "visual", label: "Visual Teacher" },
  { id: "step", label: "Step-by-Step" },
  { id: "socratic", label: "Socratic" },
  { id: "challenge", label: "Challenge" },
  { id: "patient", label: "Patient" },
];

export default function TutorChat() {
  const { conversationId } = useParams();
  const nav = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const subjects = useAllSubjects();
  const conversations = useStore((s) => s.conversations);
  const notes = useStore((s) => s.notes);
  const addMessage = useStore((s) => s.addMessage);
  const renameConversation = useStore((s) => s.renameConversation);
  const setConversationNote = useStore((s) => s.setConversationNote);
  const setConversationPersonality = useStore((s) => s.setConversationPersonality);
  const deleteConversation = useStore((s) => s.deleteConversation);
  const setLastContinue = useStore((s) => s.setLastContinue);
  const logStudySession = useStore((s) => s.logStudySession);
  const addXp = useStore((s) => s.addXp);
  const voiceEnabled = useStore((s) => s.voiceEnabled);
  const subscription = useStore((s) => s.subscription);
  const usage = useStore((s) => s.usage);
  const bumpUsage = useStore((s) => s.bumpUsage);
  const resetUsageIfNewDay = useStore((s) => s.resetUsageIfNewDay);
  const grade = useStore((s) => s.grade);
  const explanationStyle = useStore((s) => s.explanationStyle);

  const convo = conversations.find((c) => c.id === conversationId);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [noteModal, setNoteModal] = useState(false);
  const [listening, setListening] = useState(false);
  const [lastSource, setLastSource] = useState<"server" | "offline" | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => resetUsageIfNewDay(), [resetUsageIfNewDay]);
  useEffect(() => {
    const ask = searchParams.get("ask");
    if (ask) {
      setInput(ask);
      setSearchParams((p) => { p.delete("ask"); return p; }, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [convo?.messages.length]);

  const note = convo?.noteId ? notes.find((n) => n.id === convo.noteId) : null;
  const premium = isPremium(subscription);
  const remaining = FREE_LIMITS.aiMessagesPerDay - usage.aiMessages;

  if (!convo) {
    return (
      <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
        <p className="text-ink-soft">This conversation doesn't exist anymore.</p>
        <button className="btn-primary" onClick={() => nav("/learn")}>
          Back to Learn
        </button>
      </div>
    );
  }

  const c = convo;

  async function send(initialMode: TutorMode, overrideText?: string) {
    let mode = initialMode;
    let text = (overrideText ?? input).trim();
    const slashMatch = text.match(/^\/(\w+)\s*([\s\S]*)$/);
    if (slashMatch && SLASH_COMMANDS[slashMatch[1].toLowerCase()]) {
      mode = SLASH_COMMANDS[slashMatch[1].toLowerCase()]!;
      text = slashMatch[2].trim() || c.topic || c.title;
    }
    if (!text && mode !== "quiz") return;
    if (!premium && remaining <= 0) {
      notify("You've used today's free AI messages — upgrade for unlimited.", "info");
      nav("/premium");
      return;
    }
    setInput("");
    setSending(true);
    const displayText = text || (mode === "quiz" ? "Quiz me" : mode.charAt(0).toUpperCase() + mode.slice(1));
    addMessage(c.id, { role: "user", text: displayText, mode });
    if (c.title === "New conversation" && c.messages.length === 0) {
      renameConversation(c.id, displayText.slice(0, 48));
    }

    const history: TutorApiMessage[] = [...c.messages, { role: "user" as const, text: displayText, id: "", at: 0 }].map((m) => ({
      role: m.role,
      content: m.text,
    }));

    let replyText: string | undefined;
    let quiz: QuizQuestion[] | undefined;
    let source: "server" | "offline" = "offline";
    try {
      replyText = await callTutorApi(history, {
        mode,
        personality: c.personality,
        subject: subjectName(c.subjectId, subjects),
        topic: c.topic,
        noteText: note?.body,
        grade,
        explanationStyle,
      });
      source = "server";
    } catch {
      const lastMsg = c.messages[c.messages.length - 1];
      const engineOut =
        mode === "example" && lastMsg?.role === "assistant"
          ? { text: tryAnotherWay(lastMsg.text, c.personality) }
          : localTutorReply({ message: text || displayText, mode, personality: c.personality, subjectId: c.subjectId, context: note?.body });
      replyText = engineOut.text;
      quiz = engineOut.quiz;
    }

    addMessage(c.id, { role: "assistant", text: replyText, mode, source, quiz });
    bumpUsage("aiMessages");
    addXp(2);
    logStudySession({ subjectId: c.subjectId, topic: c.topic ?? c.title, minutes: 2, kind: "tutor" });
    setLastContinue({ subjectId: c.subjectId, topic: c.topic ?? c.title, conversationId: c.id });
    setLastSource(source);
    setSending(false);
    if (voiceEnabled && speechSupported()) speak(replyText);
  }

  function toggleMic() {
    if (listening) {
      setListening(false);
      return;
    }
    const rec = createRecognizer(
      (text) => setInput((prev) => (prev ? prev + " " + text : text)),
      () => setListening(false),
    );
    if (!rec) {
      notify("Voice input isn't supported in this browser.", "error");
      return;
    }
    setListening(true);
    rec.start();
  }

  return (
    <div className="flex h-dvh flex-col md:h-auto">
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-line bg-surface/90 px-3 py-3 backdrop-blur-sm">
        <button className="icon-btn" onClick={() => nav("/learn")} aria-label="Back">
          <Icon name="arrow-left" size={18} />
        </button>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-base">{subjectEmoji(convo.subjectId, subjects)}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-sm font-bold text-ink">{convo.title}</p>
          <p className="truncate text-[11px] text-ink-faint">
            {PERSONALITIES.find((p) => p.id === convo.personality)?.label}
            {note ? ` · grounded in "${note.title}"` : ""}
            {lastSource && ` · ${lastSource === "server" ? "AI tutor" : "Offline tutor"}`}
          </p>
        </div>
        <button className="icon-btn" onClick={() => setNoteModal(true)} aria-label="Attach notes">
          <Icon name="bookmark" size={16} />
        </button>
        <button className="icon-btn" onClick={() => { deleteConversation(convo.id); nav("/learn"); }} aria-label="Delete conversation">
          <Icon name="trash" size={16} />
        </button>
      </header>

      <div className="flex gap-2 overflow-x-auto border-b border-line px-3 py-2">
        {PERSONALITIES.map((p) => (
          <button key={p.id} onClick={() => setConversationPersonality(convo.id, p.id)} className={convo.personality === p.id ? "chip-active" : "chip"}>
            {p.label}
          </button>
        ))}
      </div>

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-3 py-4">
        {convo.messages.length === 0 && (
          <div className="flex flex-col items-center gap-2 pt-10 text-center text-ink-soft">
            <Icon name="sparkle" size={28} className="text-accent" />
            <p className="max-w-xs text-sm">Ask a question, paste a problem, or tap a quick action below to get started.</p>
          </div>
        )}
        {convo.messages.map((m) => (
          <MessageBubble key={m.id} message={m} conversationId={convo.id} subjectId={convo.subjectId} topic={convo.topic ?? convo.title} voiceEnabled={voiceEnabled} />
        ))}
        {sending && (
          <div className="bubble-ai flex gap-1 py-4">
            <span className="h-2 w-2 animate-pulse-soft rounded-full bg-ink-faint" />
            <span className="h-2 w-2 animate-pulse-soft rounded-full bg-ink-faint [animation-delay:150ms]" />
            <span className="h-2 w-2 animate-pulse-soft rounded-full bg-ink-faint [animation-delay:300ms]" />
          </div>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto border-t border-line px-3 py-2">
        {QUICK_ACTIONS.map((a) => (
          <button key={a.mode} disabled={sending} className="chip" onClick={() => send(a.mode, a.mode === "quiz" ? "" : input || convo.topic || convo.title)}>
            <Icon name={a.icon} size={14} /> {a.label}
          </button>
        ))}
      </div>

      <div className="border-t border-line bg-surface p-3">
        {!premium && (
          <p className="mb-1.5 px-1 text-[11px] text-ink-faint">{Math.max(0, remaining)} free tutor messages left today</p>
        )}
        <div className="flex items-end gap-2">
          <textarea
            className="textarea max-h-32 min-h-[48px] flex-1"
            rows={1}
            placeholder="Ask anything you're learning..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send("explain");
              }
            }}
          />
          {recognitionSupported() && (
            <button className={listening ? "icon-btn bg-red text-on-accent" : "icon-btn"} onClick={toggleMic} aria-label="Voice input">
              <Icon name={listening ? "mic-off" : "mic"} size={18} />
            </button>
          )}
          <button className="btn-primary !rounded-full !px-4" disabled={sending || !input.trim()} onClick={() => send("explain")} aria-label="Send">
            <Icon name="send" size={17} />
          </button>
        </div>
      </div>

      <Modal open={noteModal} onClose={() => setNoteModal(false)} title="Ground this chat in a note">
        <div className="flex flex-col gap-2">
          <button
            className="chip justify-center py-2.5"
            onClick={() => {
              setConversationNote(convo.id, null);
              setNoteModal(false);
            }}
          >
            No note (general questions)
          </button>
          {notes.length === 0 && <p className="py-4 text-center text-sm text-ink-soft">No notes yet — create one from the Notes tab.</p>}
          {notes.map((n) => (
            <button
              key={n.id}
              className={`card-flat flex items-center justify-between px-3.5 py-3 text-left ${convo.noteId === n.id ? "border border-accent" : ""}`}
              onClick={() => {
                setConversationNote(convo.id, n.id);
                setNoteModal(false);
              }}
            >
              <span className="truncate text-sm font-semibold text-ink">{n.title}</span>
              {convo.noteId === n.id && <Icon name="check" size={16} className="text-accent-dark" />}
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}

function MessageBubble({
  message,
  conversationId,
  subjectId,
  topic,
  voiceEnabled,
}: {
  message: ChatMessage;
  conversationId: string;
  subjectId: string | null;
  topic: string;
  voiceEnabled: boolean;
}) {
  const [speaking, setSpeaking] = useState(false);
  if (message.role === "user") {
    return <div className="bubble-user animate-pop-in">{message.text}</div>;
  }
  return (
    <div className="animate-pop-in">
      <div className="bubble-ai">
        {renderInline(message.text)}
        {voiceEnabled && speechSupported() && (
          <button
            className="ml-2 mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-accent-dark"
            onClick={() => {
              if (speaking) {
                stopSpeech();
                setSpeaking(false);
              } else {
                setSpeaking(true);
                speak(message.text, { onEnd: () => setSpeaking(false) });
              }
            }}
          >
            <Icon name={speaking ? "pause" : "volume"} size={13} /> {speaking ? "Stop" : "Read aloud"}
          </button>
        )}
      </div>
      {message.quiz && message.quiz.length > 0 && <InlineQuiz questions={message.quiz} conversationId={conversationId} subjectId={subjectId} topic={topic} />}
    </div>
  );
}

function InlineQuiz({ questions, subjectId, topic }: { questions: QuizQuestion[]; conversationId: string; subjectId: string | null; topic: string }) {
  const recordQuizResult = useStore((s) => s.recordQuizResult);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [multiAnswers, setMultiAnswers] = useState<Record<string, string[]>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);

  function isCorrect(q: QuizQuestion): boolean {
    if (q.type === "multiselect") {
      const given = (multiAnswers[q.id] ?? []).map((s) => s.toLowerCase()).sort();
      const correctSet = q.answer.split(",").map((s) => s.trim().toLowerCase()).sort();
      return JSON.stringify(given) === JSON.stringify(correctSet);
    }
    return (answers[q.id] ?? "").trim().toLowerCase() === q.answer.trim().toLowerCase();
  }

  function check() {
    const attempts = questions.map((q) => {
      const correct = isCorrect(q);
      const givenAnswer = q.type === "multiselect" ? (multiAnswers[q.id] ?? []).join(", ") : answers[q.id] ?? "";
      return { id: `${q.id}-${Date.now()}`, questionId: q.id, question: q, givenAnswer, correct, at: Date.now() };
    });
    recordQuizResult(subjectId, topic, attempts);
    setRevealed(Object.fromEntries(questions.map((q) => [q.id, true])));
    setSubmitted(true);
  }

  const score = questions.filter((q) => revealed[q.id] && isCorrect(q)).length;

  return (
    <div className="mr-auto mt-2 w-full max-w-[88%] space-y-3">
      {questions.map((q, i) => (
        <div key={q.id} className="card p-3.5">
          <p className="mb-2 text-sm font-semibold text-ink">
            {i + 1}. {q.prompt}
          </p>
          {q.type === "multiselect" && q.choices ? (
            <div className="grid grid-cols-1 gap-1.5">
              {q.choices.map((c) => {
                const sel = multiAnswers[q.id] ?? [];
                const checked = sel.includes(c);
                const correctSet = q.answer.split(",").map((s) => s.trim().toLowerCase());
                const isCorrectChoice = revealed[q.id] && correctSet.includes(c.toLowerCase());
                const isWrongChecked = revealed[q.id] && checked && !isCorrectChoice;
                return (
                  <button
                    key={c}
                    disabled={revealed[q.id]}
                    onClick={() => setMultiAnswers((m) => ({ ...m, [q.id]: checked ? sel.filter((x) => x !== c) : [...sel, c] }))}
                    className={`rounded-xl border px-3 py-2 text-left text-sm ${
                      isCorrectChoice ? "border-green bg-green-soft text-ink" : isWrongChecked ? "border-red bg-red-soft text-ink" : checked ? "border-accent bg-accent-soft" : "border-line bg-surface-2"
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          ) : q.choices ? (
            <div className="grid grid-cols-1 gap-1.5">
              {q.choices.map((c) => {
                const chosen = answers[q.id] === c;
                const isCorrect = revealed[q.id] && c.toLowerCase() === q.answer.toLowerCase();
                const isWrong = revealed[q.id] && chosen && !isCorrect;
                return (
                  <button
                    key={c}
                    disabled={revealed[q.id]}
                    onClick={() => setAnswers((a) => ({ ...a, [q.id]: c }))}
                    className={`rounded-xl border px-3 py-2 text-left text-sm ${
                      isCorrect ? "border-green bg-green-soft text-ink" : isWrong ? "border-red bg-red-soft text-ink" : chosen ? "border-accent bg-accent-soft" : "border-line bg-surface-2"
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          ) : (
            <input
              className="input"
              placeholder="Type your answer"
              disabled={revealed[q.id]}
              value={answers[q.id] ?? ""}
              onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
            />
          )}
          {revealed[q.id] && <p className="mt-2 text-xs text-ink-soft">{q.explanation}</p>}
        </div>
      ))}
      {!submitted ? (
        <button className="btn-primary w-full" onClick={check}>
          Check answers
        </button>
      ) : (
        <p className="text-center text-sm font-semibold text-ink-soft">
          You got {score} / {questions.length}
        </p>
      )}
    </div>
  );
}

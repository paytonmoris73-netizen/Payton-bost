import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useStore, useAllSubjects } from "../store";
import { Icon } from "../components/Icon";
import { notify } from "../components/Toast";
import { subjectEmoji, subjectName } from "../data";
import { localTutorReply } from "../tutorEngine";
import { callTutorApi, type TutorApiMessage } from "../api";
import { isPremium, FREE_LIMITS } from "../premium";
import { speak, stopSpeech, speechSupported, recognitionSupported, createRecognizer, type Recognizer } from "../speech";
import { renderInline } from "../markdown";

/**
 * Hands-free voice tutor: listen -> transcribe -> reply -> speak -> listen again,
 * on a loop, with tap-to-interrupt. Real Web Speech STT/TTS, same tutor engine
 * (server AI + offline fallback) as the text chat — this is a different front
 * end on the same brain, not a parallel tutor.
 */
type Phase = "idle" | "listening" | "thinking" | "speaking";

export default function VoiceClassroom() {
  const nav = useNavigate();
  const [searchParams] = useSearchParams();
  const subjects = useAllSubjects();
  const conversations = useStore((s) => s.conversations);
  const createConversation = useStore((s) => s.createConversation);
  const addMessage = useStore((s) => s.addMessage);
  const logStudySession = useStore((s) => s.logStudySession);
  const addXp = useStore((s) => s.addXp);
  const subscription = useStore((s) => s.subscription);
  const usage = useStore((s) => s.usage);
  const bumpUsage = useStore((s) => s.bumpUsage);
  const resetUsageIfNewDay = useStore((s) => s.resetUsageIfNewDay);
  const grade = useStore((s) => s.grade);
  const explanationStyle = useStore((s) => s.explanationStyle);
  const teachingPersonality = useStore((s) => s.teachingPersonality);

  const [convoId, setConvoId] = useState<string | null>(null);
  const [subjectId, setSubjectId] = useState<string | null>(searchParams.get("subject") ?? null);
  const [topic, setTopic] = useState(searchParams.get("topic") ?? "");
  const [phase, setPhase] = useState<Phase>("idle");
  const [handsFree, setHandsFree] = useState(true);
  const [lastSource, setLastSource] = useState<"server" | "offline" | null>(null);

  const phaseRef = useRef<Phase>("idle");
  const handsFreeRef = useRef(true);
  const recRef = useRef<Recognizer | null>(null);
  const gotResultRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => resetUsageIfNewDay(), [resetUsageIfNewDay]);
  useEffect(() => { phaseRef.current = phase; }, [phase]);
  useEffect(() => { handsFreeRef.current = handsFree; }, [handsFree]);
  useEffect(() => {
    return () => {
      stopSpeech();
      recRef.current?.stop();
    };
  }, []);

  const convo = convoId ? conversations.find((c) => c.id === convoId) : null;
  const premium = isPremium(subscription);
  const remaining = FREE_LIMITS.aiMessagesPerDay - usage.aiMessages;
  const micOk = recognitionSupported();
  const voiceOk = speechSupported();

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [convo?.messages.length]);

  function startSession() {
    const id = createConversation(subjectId, topic.trim() || null, teachingPersonality);
    setConvoId(id);
  }

  function endSession() {
    stopSpeech();
    recRef.current?.stop();
    recRef.current = null;
    setPhase("idle");
    setConvoId(null);
  }

  function startListening() {
    if (!micOk) {
      notify("Voice input isn't supported in this browser — try Chrome, Edge, or Safari.", "error");
      return;
    }
    stopSpeech();
    gotResultRef.current = false;
    setPhase("listening");
    const rec = createRecognizer(
      (text) => {
        gotResultRef.current = true;
        handleUtterance(text);
      },
      () => {
        if (!gotResultRef.current && phaseRef.current === "listening") setPhase("idle");
      },
    );
    if (!rec) {
      notify("Voice input isn't supported in this browser — try Chrome, Edge, or Safari.", "error");
      setPhase("idle");
      return;
    }
    recRef.current = rec;
    rec.start();
  }

  function stopListening() {
    recRef.current?.stop();
    recRef.current = null;
    setPhase("idle");
  }

  function speakReply(text: string) {
    if (!voiceOk) {
      setPhase("idle");
      if (handsFreeRef.current) startListening();
      return;
    }
    setPhase("speaking");
    speak(text, {
      onEnd: () => {
        if (phaseRef.current === "speaking") {
          setPhase("idle");
          if (handsFreeRef.current) startListening();
        }
      },
    });
  }

  async function handleUtterance(text: string) {
    if (!convo) return;
    const trimmed = text.trim();
    if (!trimmed) {
      setPhase("idle");
      return;
    }
    if (!premium && remaining <= 0) {
      setPhase("idle");
      notify("You've used today's free AI messages — upgrade for unlimited.", "info");
      nav("/premium");
      return;
    }
    setPhase("thinking");
    addMessage(convo.id, { role: "user", text: trimmed, mode: "explain" });

    const history: TutorApiMessage[] = [...convo.messages, { role: "user" as const, text: trimmed, id: "", at: 0 }].map((m) => ({
      role: m.role,
      content: m.text,
    }));

    let replyText: string;
    let source: "server" | "offline" = "offline";
    try {
      replyText = await callTutorApi(history, {
        mode: "explain",
        personality: convo.personality,
        subject: subjectName(convo.subjectId, subjects),
        topic: convo.topic,
        grade,
        explanationStyle,
      });
      source = "server";
    } catch {
      replyText = localTutorReply({ message: trimmed, mode: "explain", personality: convo.personality, subjectId: convo.subjectId }).text;
    }

    addMessage(convo.id, { role: "assistant", text: replyText, mode: "explain", source });
    bumpUsage("aiMessages");
    addXp(2);
    logStudySession({ subjectId: convo.subjectId, topic: convo.topic ?? "Voice classroom", minutes: 2, kind: "tutor" });
    setLastSource(source);
    speakReply(replyText);
  }

  function tapMic() {
    if (phase === "speaking") {
      stopSpeech();
      startListening();
    } else if (phase === "listening") {
      stopListening();
    } else if (phase === "idle") {
      startListening();
    }
  }

  if (!convo) {
    return (
      <div className="flex flex-col gap-5 px-4 py-5">
        <header className="flex items-center gap-2">
          <button className="icon-btn" onClick={() => nav(-1)} aria-label="Back">
            <Icon name="arrow-left" size={18} />
          </button>
          <div>
            <h1 className="font-display text-lg font-bold text-ink">Live Voice Classroom</h1>
            <p className="text-xs text-ink-soft">Talk it out — a hands-free AI tutor that listens, answers, and lets you interrupt anytime.</p>
          </div>
        </header>

        {!micOk && (
          <div className="card-flat flex items-start gap-2 border border-amber/40 bg-amber-soft p-3 text-sm text-ink">
            <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
            <p>This browser doesn't support voice input, so you won't be able to speak to the tutor here — try Chrome, Edge, or Safari on this device.</p>
          </div>
        )}

        <div className="card space-y-3 p-4">
          <p className="text-sm font-semibold text-ink">Subject</p>
          <div className="flex flex-wrap gap-2">
            <button className={subjectId === null ? "chip-active" : "chip"} onClick={() => setSubjectId(null)}>
              General
            </button>
            {subjects.map((s) => (
              <button key={s.id} className={subjectId === s.id ? "chip-active" : "chip"} onClick={() => setSubjectId(s.id)}>
                {s.emoji} {s.name}
              </button>
            ))}
          </div>
          <p className="text-sm font-semibold text-ink">Topic (optional)</p>
          <input className="input" placeholder="e.g. the French Revolution, quadratic formula..." value={topic} onChange={(e) => setTopic(e.target.value)} />
        </div>

        <label className="card-flat flex items-center justify-between p-3.5">
          <span className="text-sm font-semibold text-ink">Hands-free mode</span>
          <button
            className={`relative h-6 w-11 rounded-full transition-colors ${handsFree ? "bg-accent" : "bg-surface-3"}`}
            onClick={() => setHandsFree((v) => !v)}
            aria-label="Toggle hands-free listening"
          >
            <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${handsFree ? "translate-x-5" : "translate-x-0.5"}`} />
          </button>
        </label>
        <p className="-mt-3 px-1 text-[11px] text-ink-faint">
          {handsFree ? "The tutor starts listening again automatically after each answer." : "You'll tap the mic to start each question."}
        </p>

        {!premium && <p className="px-1 text-[11px] text-ink-faint">{Math.max(0, remaining)} free tutor messages left today</p>}

        <button className="btn-primary" onClick={startSession}>
          Start session
        </button>
      </div>
    );
  }

  const statusLabel =
    phase === "listening" ? "Listening…" : phase === "thinking" ? "Thinking…" : phase === "speaking" ? "Speaking — tap to interrupt" : micOk ? "Tap to talk" : "Voice input unavailable";

  return (
    <div className="flex h-dvh flex-col md:h-auto">
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-line bg-surface/90 px-3 py-3 backdrop-blur-sm">
        <button className="icon-btn" onClick={endSession} aria-label="Back">
          <Icon name="arrow-left" size={18} />
        </button>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-base">{subjectEmoji(convo.subjectId, subjects)}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-sm font-bold text-ink">{convo.topic ?? "Voice classroom"}</p>
          <p className="truncate text-[11px] text-ink-faint">
            {subjectName(convo.subjectId, subjects)}
            {lastSource && ` · ${lastSource === "server" ? "AI tutor" : "Offline tutor"}`}
          </p>
        </div>
        <button className="icon-btn" onClick={endSession} aria-label="End session">
          <Icon name="x" size={16} />
        </button>
      </header>

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-3 py-4">
        {convo.messages.length === 0 && (
          <div className="flex flex-col items-center gap-2 pt-10 text-center text-ink-soft">
            <Icon name="mic" size={28} className="text-accent" />
            <p className="max-w-xs text-sm">Tap the mic and ask your question out loud.</p>
          </div>
        )}
        {convo.messages.map((m) => (
          <div key={m.id} className="animate-pop-in">
            {m.role === "user" ? <div className="bubble-user">{m.text}</div> : <div className="bubble-ai">{renderInline(m.text)}</div>}
          </div>
        ))}
        {phase === "thinking" && (
          <div className="bubble-ai flex gap-1 py-4">
            <span className="h-2 w-2 animate-pulse-soft rounded-full bg-ink-faint" />
            <span className="h-2 w-2 animate-pulse-soft rounded-full bg-ink-faint [animation-delay:150ms]" />
            <span className="h-2 w-2 animate-pulse-soft rounded-full bg-ink-faint [animation-delay:300ms]" />
          </div>
        )}
      </div>

      <div className="flex flex-col items-center gap-3 border-t border-line bg-surface p-5">
        {!premium && <p className="text-[11px] text-ink-faint">{Math.max(0, remaining)} free tutor messages left today</p>}
        <button
          disabled={!micOk && phase !== "speaking"}
          onClick={tapMic}
          aria-label={statusLabel}
          className={`grid h-20 w-20 place-items-center rounded-full shadow-lg transition-colors ${
            phase === "listening"
              ? "animate-pulse-soft bg-red text-on-accent"
              : phase === "speaking"
                ? "bg-accent text-on-accent"
                : phase === "thinking"
                  ? "bg-surface-3 text-ink-faint"
                  : "bg-accent text-on-accent"
          }`}
        >
          <Icon name={phase === "listening" ? "mic-off" : phase === "speaking" ? "volume" : phase === "thinking" ? "bolt" : "mic"} size={30} />
        </button>
        <p className="text-sm font-semibold text-ink-soft">{statusLabel}</p>
        <button
          className={handsFree ? "chip-active" : "chip"}
          onClick={() => setHandsFree((v) => !v)}
        >
          <Icon name="refresh" size={13} /> Hands-free {handsFree ? "on" : "off"}
        </button>
      </div>
    </div>
  );
}

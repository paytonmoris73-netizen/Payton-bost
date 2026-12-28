import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { actions, newId, nowIso, useData } from "../data/store";
import type { AssistantMode, ChatMessage, Conversation, Proposal } from "../data/types";
import { streamChat } from "../lib/assistantApi";
import { addDays, formatDate, formatMinutes, occurrencesBetween } from "../lib/dates";
import { takeAssistantPrefill } from "../lib/handoff";
import { recognitionSupported, speak, stopSpeech, synthesisSupported } from "../lib/speech";
import { useNow } from "../lib/useNow";
import { Button } from "../ui/Button";
import { ConfirmButton } from "../ui/ConfirmButton";
import { Glass } from "../ui/Glass";
import { Icon } from "../ui/Icon";
import { PageHead } from "../ui/PageHead";
import { ProposalCard } from "../ui/ProposalCard";
import { RichText } from "../ui/RichText";
import { VoiceMode } from "../ui/VoiceMode";
import { authHeaders } from "../data/supabase/client";

const MODES: { id: AssistantMode; label: string; blurb: string }[] = [
  { id: "talk", label: "Talk", blurb: "Ask anything or think out loud." },
  { id: "plan", label: "Plan", blurb: "Turn what you need to do into a schedule you can review." },
  { id: "learn", label: "Learn", blurb: "Be taught step by step, then practise." },
  { id: "myday", label: "My Day", blurb: "A short briefing built from your own plans." },
];

const SUGGESTIONS: Record<AssistantMode, string[]> = {
  talk: ["Help me prioritise my tasks.", "Explain something I don't understand.", "Help me organise my assignments.", "Summarise my notes."],
  plan: ["I need to finish science homework, study Spanish and clean my room tomorrow.", "Help me find time to study this afternoon.", "Help me plan my week.", "Create a study schedule for my next test."],
  learn: ["Explain how fractions work.", "Help me prepare for my Spanish test.", "Teach me the basics of photosynthesis."],
  myday: [],
};

const LEARN_STYLES: { label: string; prefix: string }[] = [
  { label: "Simple explanation", prefix: "Explain this in simple terms: " },
  { label: "Examples", prefix: "Give me worked examples of: " },
  { label: "Guide me", prefix: "Guide me through this step by step, asking me questions as we go: " },
  { label: "Quick review", prefix: "Give me a quick review of: " },
  { label: "Test my knowledge", prefix: "Test my knowledge with a few questions, one at a time, about: " },
  { label: "Visual explanation", prefix: "Explain this with a simple text diagram or table: " },
  { label: "Full lesson", prefix: "Teach me a short structured lesson I can save as a note, on: " },
];

type Status = { state: "loading" } | { state: "offline" } | { state: "ready"; configured: boolean; provider: string; model: string };

export function Assistant() {
  const { conversations, events, tasks, homework, notes, settings } = useData();
  const { today } = useNow(settings.timeZone);
  const [status, setStatus] = useState<Status>({ state: "loading" });
  const [activeId, setActiveId] = useState<string | null>(null);
  const [mode, setMode] = useState<AssistantMode>("talk");
  const [input, setInput] = useState("");
  const [share, setShare] = useState(false);
  const [streaming, setStreaming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [noteId, setNoteId] = useState("");
  const abort = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const p = takeAssistantPrefill();
    if (p) { setInput(p.text); if (p.mode) setMode(p.mode); }
  }, []);

  useEffect(() => {
    const c = new AbortController();
    authHeaders()
      .then((headers) => fetch("/api/lifeflow/ai/status", { signal: c.signal, headers }))
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("status"))))
      .then((j: { configured: boolean; provider: string; model: string }) => setStatus({ state: "ready", ...j }))
      .catch(() => !c.signal.aborted && setStatus({ state: "offline" }));
    return () => c.abort();
  }, []);

  useEffect(() => () => { abort.current?.abort(); stopSpeech(); }, []);

  const sorted = useMemo(() => [...conversations].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [conversations]);
  const active = conversations.find((c) => c.id === activeId) ?? null;
  const messages = active?.messages ?? [];
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [messages.length, streaming]);

  /** Plain-text snapshot of the user's own plans. Built and sent only with their consent. */
  const buildContext = useCallback(() => {
    const evs = occurrencesBetween(events, today, addDays(today, 7)).slice(0, 40);
    const open = tasks.filter((t) => !t.done).slice(0, 40);
    const hw = homework.filter((h) => h.status !== "done").slice(0, 20);
    return [
      `Today is ${formatDate(today, { weekday: "long", year: "numeric", month: "long", day: "numeric" })} (${today}, time zone ${settings.timeZone}).`,
      "Events, next 7 days:", ...(evs.length ? evs.map((o) => `- [id:${o.event.id}] ${o.date} ${o.event.allDay ? "all day" : `${formatMinutes(o.event.start, false)}-${formatMinutes(o.event.end, false)}`} ${o.event.title}${o.event.repeat !== "none" ? " (repeats)" : ""}`) : ["- none"]),
      "Open tasks:", ...(open.length ? open.map((t) => `- ${t.title}${t.dueDate ? ` (due ${t.dueDate})` : ""}, ${t.priority} priority`) : ["- none"]),
      "Open homework:", ...(hw.length ? hw.map((h) => `- ${h.title} [${h.subject}]${h.dueDate ? ` (due ${h.dueDate})` : ""}`) : ["- none"]),
    ].join("\n");
  }, [events, tasks, homework, today, settings.timeZone]);

  const persist = (conv: Conversation) => actions.save("conversations", conv);
  const ready = status.state === "ready" && status.configured;

  /** Sends a message. Returns the assistant's text, or null if nothing usable came back. */
  const send = async (text: string, opts: { forceContext?: boolean; base?: Conversation; mode?: AssistantMode } = {}): Promise<string | null> => {
    const content = text.trim();
    if (!content || busy || !ready) return null;
    const useMode = opts.mode ?? mode;
    const now = nowIso();
    const userMsg: ChatMessage = { id: newId(), role: "user", content, at: now };
    const conv: Conversation = opts.base ?? active ?? { id: newId(), title: content.slice(0, 60), messages: [], createdAt: now, updatedAt: now };
    const withUser: Conversation = { ...conv, messages: [...conv.messages, userMsg], updatedAt: now };
    persist(withUser);
    setActiveId(withUser.id);
    setInput("");
    setBusy(true);
    setStreaming("");
    const ctrl = new AbortController();
    abort.current = ctrl;
    const result = await streamChat({
      messages: withUser.messages.filter((m) => !m.error).map((m) => ({ role: m.role, content: m.content || "(proposal)" })),
      context: share || opts.forceContext ? buildContext() : "",
      mode: useMode, signal: ctrl.signal, onText: setStreaming,
    });
    const out: ChatMessage[] = [];
    if (result.error) out.push({ id: newId(), role: "assistant", content: result.error, at: nowIso(), error: true });
    else {
      const [first, ...rest] = result.proposals;
      if (result.text || first) out.push({ id: newId(), role: "assistant", content: result.text + (ctrl.signal.aborted ? "\n\n(stopped)" : ""), at: nowIso(), ...(first ? { proposal: first } : {}) });
      rest.forEach((p) => out.push({ id: newId(), role: "assistant", content: "", at: nowIso(), proposal: p }));
    }
    if (out.length) persist({ ...withUser, messages: [...withUser.messages, ...out], updatedAt: nowIso() });
    setStreaming(null);
    setBusy(false);
    abort.current = null;
    if (!result.error && result.text && settings.speakReplies && synthesisSupported() && !voiceOpen) readAloud(out[0].id, result.text);
    return result.error ? null : result.text || (result.proposals.length ? "I've put a suggestion on screen for you to review." : null);
  };

  const readAloud = (id: string, text: string) => {
    if (speakingId === id) { stopSpeech(); setSpeakingId(null); return; }
    speak(text, { rate: settings.voiceRate, voiceURI: settings.voiceURI, onStart: () => setSpeakingId(id), onEnd: () => setSpeakingId((s) => (s === id ? null : s)), onError: () => setSpeakingId(null) });
  };

  const retry = () => {
    if (!active) return;
    const last = [...active.messages].reverse().findIndex((m) => m.role === "user");
    if (last < 0) return;
    const idx = active.messages.length - 1 - last;
    void send(active.messages[idx].content, { base: { ...active, messages: active.messages.slice(0, idx) } });
  };

  const copy = async (m: ChatMessage) => {
    try { await navigator.clipboard.writeText(m.content); setCopied(m.id); window.setTimeout(() => setCopied(null), 1500); } catch { setCopied(null); }
  };

  const resolve = (msgId: string, status: "accepted" | "dismissed", edited: Proposal) => {
    if (!active) return;
    persist({ ...active, messages: active.messages.map((m) => (m.id === msgId ? { ...m, proposal: { ...edited, status } as Proposal } : m)), updatedAt: nowIso() });
  };

  const fromNote = (kind: "flashcards" | "quiz") => {
    const n = notes.find((x) => x.id === noteId);
    if (!n) return;
    void send(`Create ${kind === "flashcards" ? "flashcards" : "a practice quiz"} from my note below. Use only what is in the note.\n\nTitle: ${n.title}\n\n${n.body.slice(0, 6000)}`, { mode: "learn" });
  };

  const modeInfo = MODES.find((m) => m.id === mode)!;
  const micOk = recognitionSupported();

  return (
    <div className="page">
      <PageHead eyebrow="Assistant" title="Ask for help"
        sub={status.state === "ready" && status.configured ? `Powered by ${status.provider} (${status.model}). Replies are AI-generated and can be wrong.` : "Your AI assistant"}
        actions={<Button icon="plus" onClick={() => { setActiveId(null); setInput(""); stopSpeech(); }}>New conversation</Button>} />

      {status.state === "loading" && <Glass><p className="page-sub">Checking the assistant…</p></Glass>}
      {status.state === "offline" && (
        <div className="banner banner--error" role="alert"><span className="grow"><strong>The assistant server can't be reached.</strong> The AI only works when the app is run with its server (<code>npm run dev</code>). This copy runs without one, so replies are not available. Your conversations are still saved here.</span></div>
      )}
      {status.state === "ready" && !status.configured && (
        <Glass tone="strong" aria-labelledby="setup-h">
          <h2 className="section-title" id="setup-h">Set up the assistant</h2>
          <p className="page-sub" style={{ margin: "6px 0 10px" }}>The integration is built, but it needs an API key on the server. Nothing is sent anywhere until you add one, and the key never reaches the browser.</p>
          <ol className="rich"><li>Copy <code>.env.example</code> to <code>.env</code>.</li><li>Set <code>ANTHROPIC_API_KEY</code> to your key.</li><li>Restart the server (<code>npm run dev</code>).</li></ol>
          <p className="field-hint">Optional: <code>LIFEFLOW_MODEL</code> chooses the model. Providers are replaceable in <code>server/ai</code>.</p>
        </Glass>
      )}

      <div className="segmented" role="group" aria-label="Assistant mode" style={{ justifySelf: "start" }}>
        {MODES.map((m) => <button key={m.id} aria-pressed={mode === m.id} onClick={() => setMode(m.id)}>{m.label}</button>)}
      </div>
      <p className="page-sub" style={{ marginTop: -8 }}>{modeInfo.blurb} Switching modes keeps your conversation.</p>

      <div className="chat">
        <Glass className="chat-history" pad="sm" aria-labelledby="hist-h">
          <h2 className="eyebrow" id="hist-h" style={{ marginBottom: 8 }}>History</h2>
          {sorted.length === 0 ? <p className="page-sub">No conversations yet.</p> : (
            <ul className="task-list">
              {sorted.map((c) => (
                <li key={c.id}><button className="note-item" aria-current={c.id === activeId} onClick={() => setActiveId(c.id)}>
                  <span className="task-title">{c.title}</span><span className="note-snippet">{new Date(c.updatedAt).toLocaleString()}</span></button></li>
              ))}
            </ul>
          )}
          {active && <div style={{ marginTop: 12 }}><ConfirmButton label="Delete this conversation" onConfirm={() => { actions.remove("conversations", active.id); setActiveId(null); }} /></div>}
        </Glass>

        <Glass className="chat-main" pad="none">
          <div className="chat-scroll" role="log" aria-live="polite" aria-label="Conversation">
            {messages.length === 0 && streaming === null ? (
              <div className="empty">
                <Icon name="assistant" className="icon art" />
                <h3>{mode === "myday" ? "Your day, briefly" : "What would you like help with?"}</h3>
                {mode === "plan" && <p>Describe what you need to do. I'll check your schedule (if you share it) and propose a plan you can edit before anything is saved.</p>}
                {mode === "learn" && <p>Pick a topic, then choose how you'd like to learn it.</p>}
                {mode === "myday" && <p>This sends your events, open tasks and homework titles to the assistant, then summarises them.</p>}
                {mode === "talk" && <p>Pick a prompt or write your own.{ready ? "" : " Suggestions fill the box; sending needs the setup above."}</p>}
                {mode === "talk" && (
                  <div className="orb-wrap">
                    <button type="button" className="mic-orb" aria-label="Start a voice conversation" disabled={!ready || !micOk} onClick={() => setVoiceOpen(true)}><Icon name="mic" width={34} height={34} /></button>
                    <span className="field-hint">{!ready ? "Voice needs the assistant to be set up." : micOk ? "Tap to talk" : "Voice isn't supported in this browser."}</span>
                  </div>
                )}
                <div className="actions-row">
                  {mode === "myday" && <Button variant="primary" disabled={!ready || busy} onClick={() => void send("Give me a short briefing for today.", { forceContext: true })}>Brief me on my day</Button>}
                  {SUGGESTIONS[mode].map((s) => <Button key={s} size="sm" onClick={() => { setInput(s); box.current?.focus(); }}>{s}</Button>)}
                </div>
              </div>
            ) : (
              <ul className="msgs">
                {messages.map((m, i) => (
                  <li key={m.id} className="msg" data-role={m.role} data-error={m.error ? true : undefined}>
                    {(m.content || m.role === "user") && <><span className="eyebrow">{m.role === "user" ? "You" : "Assistant"}</span>
                    {m.role === "assistant" && !m.error ? <RichText text={m.content} /> : <p style={{ whiteSpace: "pre-wrap" }}>{m.content}</p>}</>}
                    {m.proposal && (
                      <ProposalCard key={m.proposal.id} proposal={m.proposal} disabled={busy}
                        onResolve={(st, edited) => resolve(m.id, st, edited)}
                        onAskAnother={() => void send("Please suggest a different plan.", { mode: "plan" })} />
                    )}
                    <div className="actions-row" style={{ justifyContent: "flex-start" }}>
                      {m.role === "assistant" && !m.error && m.content && <Button size="sm" variant="ghost" icon="copy" onClick={() => void copy(m)}>{copied === m.id ? "Copied" : "Copy"}</Button>}
                      {m.role === "assistant" && !m.error && m.content && synthesisSupported() && <Button size="sm" variant="ghost" onClick={() => readAloud(m.id, m.content)}>{speakingId === m.id ? "Stop reading" : "Read aloud"}</Button>}
                      {m.error && i === messages.length - 1 && <Button size="sm" onClick={retry} disabled={busy}>Try again</Button>}
                    </div>
                  </li>
                ))}
                {streaming !== null && (
                  <li className="msg" data-role="assistant" aria-busy="true">
                    <span className="eyebrow">Assistant</span>
                    {streaming ? <RichText text={streaming} /> : <p className="page-sub">Thinking…</p>}
                  </li>
                )}
              </ul>
            )}
            <div ref={endRef} />
          </div>

          <form className="chat-input" onSubmit={(e) => { e.preventDefault(); void send(input); }}>
            {mode === "learn" && (
              <div className="learn-tools">
                <div className="segmented" role="group" aria-label="Learning style">
                  {LEARN_STYLES.map((s) => <button key={s.label} type="button" onClick={() => { setInput((cur) => s.prefix + cur.replace(/^.*?: /, "")); box.current?.focus(); }}>{s.label}</button>)}
                </div>
                {notes.length > 0 && (
                  <div className="task-toolbar-row">
                    <div className="field"><label className="sr-only" htmlFor="note-pick">Turn a note into study material</label>
                      <select id="note-pick" className="input" value={noteId} onChange={(e) => setNoteId(e.target.value)}>
                        <option value="">Turn a note into study material…</option>{notes.map((n) => <option key={n.id} value={n.id}>{n.title}</option>)}</select></div>
                    <Button size="sm" type="button" disabled={!noteId || !ready || busy} onClick={() => fromNote("flashcards")}>Make flashcards</Button>
                    <Button size="sm" type="button" disabled={!noteId || !ready || busy} onClick={() => fromNote("quiz")}>Make a quiz</Button>
                  </div>
                )}
                {noteId && <span className="field-hint">Making study material sends that note's text to the assistant.</span>}
              </div>
            )}
            <label className="check" style={{ minHeight: 32 }} data-attention={mode === "plan" && !share ? true : undefined}>
              <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} />
              <span>{mode === "plan" ? "Share my schedule, tasks and homework titles so the plan fits around them" : "Share my schedule, tasks and homework titles with the assistant for these messages"}</span>
            </label>
            <div className="chat-row">
              <label className="sr-only" htmlFor="chat-box">Message</label>
              <textarea ref={box} id="chat-box" className="input" rows={2} placeholder={ready ? "Ask anything…" : "Set up the assistant to send messages"} value={input} maxLength={8000}
                onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(input); } }} />
              <Button type="button" icon="mic" aria-label="Voice conversation" title={micOk ? "Talk to the assistant" : "Voice input isn't supported in this browser"} disabled={!ready || !micOk} onClick={() => setVoiceOpen(true)} />
              {busy ? <Button onClick={() => abort.current?.abort()}>Stop</Button> : <Button variant="primary" type="submit" icon="send" disabled={!ready || !input.trim()}>Send</Button>}
            </div>
            {!micOk && <span className="field-hint">Voice input isn't supported in this browser. Typing works everywhere.</span>}
          </form>
        </Glass>
      </div>
      {voiceOpen && <VoiceMode onClose={() => { setVoiceOpen(false); stopSpeech(); }} onSend={(t) => send(t)} />}
    </div>
  );
}

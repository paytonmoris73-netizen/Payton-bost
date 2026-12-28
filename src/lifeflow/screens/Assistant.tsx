import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { actions, newId, nowIso, useData } from "../data/store";
import type { ChatMessage, Conversation } from "../data/types";
import { addDays, formatDate, formatMinutes, occurrencesBetween } from "../lib/dates";
import { takeAssistantPrefill } from "../lib/handoff";
import { useNow } from "../lib/useNow";
import { Button } from "../ui/Button";
import { ConfirmButton } from "../ui/ConfirmButton";
import { Glass } from "../ui/Glass";
import { Icon } from "../ui/Icon";
import { PageHead } from "../ui/PageHead";
import { RichText } from "../ui/RichText";

const SUGGESTIONS = [
  "Plan my day.",
  "Help me organise my assignments.",
  "Explain something I don't understand.",
  "Create a study schedule.",
  "Summarise my notes.",
  "Help me prioritise my tasks.",
  "Help me plan my week.",
];

type Status = { state: "loading" } | { state: "offline" } | { state: "ready"; configured: boolean; provider: string; model: string };

export function Assistant() {
  const { conversations, events, tasks, homework, settings } = useData();
  const { today } = useNow(settings.timeZone);
  const [status, setStatus] = useState<Status>({ state: "loading" });
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState(() => takeAssistantPrefill() ?? "");
  const [share, setShare] = useState(false);
  const [streaming, setStreaming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const c = new AbortController();
    fetch("/api/lifeflow/ai/status", { signal: c.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("status"))))
      .then((j: { configured: boolean; provider: string; model: string }) => setStatus({ state: "ready", ...j }))
      .catch(() => !c.signal.aborted && setStatus({ state: "offline" }));
    return () => c.abort();
  }, []);

  useEffect(() => () => abort.current?.abort(), []);

  const sorted = useMemo(() => [...conversations].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [conversations]);
  const active = conversations.find((c) => c.id === activeId) ?? null;
  const messages = active?.messages ?? [];

  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [messages.length, streaming]);

  /** Plain-text snapshot of the user's own plans. Only built, and only sent, if they switch sharing on. */
  const buildContext = useCallback(() => {
    const evs = occurrencesBetween(events, today, addDays(today, 7)).slice(0, 40);
    const open = tasks.filter((t) => !t.done).slice(0, 40);
    const hw = homework.filter((h) => h.status !== "done").slice(0, 20);
    return [
      `Today is ${formatDate(today, { weekday: "long", year: "numeric", month: "long", day: "numeric" })} (${settings.timeZone}).`,
      "Events, next 7 days:", ...(evs.length ? evs.map((o) => `- ${o.date} ${o.event.allDay ? "all day" : `${formatMinutes(o.event.start, settings.hour12)}-${formatMinutes(o.event.end, settings.hour12)}`} ${o.event.title}`) : ["- none"]),
      "Open tasks:", ...(open.length ? open.map((t) => `- ${t.title}${t.dueDate ? ` (due ${t.dueDate})` : ""}, ${t.priority} priority`) : ["- none"]),
      "Open homework:", ...(hw.length ? hw.map((h) => `- ${h.title} [${h.subject}]${h.dueDate ? ` (due ${h.dueDate})` : ""}`) : ["- none"]),
    ].join("\n");
  }, [events, tasks, homework, today, settings.timeZone, settings.hour12]);

  const persist = (conv: Conversation) => actions.save("conversations", conv);

  const send = async (text: string, base?: Conversation) => {
    const content = text.trim();
    if (!content || busy || status.state !== "ready" || !status.configured) return;
    const now = nowIso();
    const userMsg: ChatMessage = { id: newId(), role: "user", content, at: now };
    const conv: Conversation = base ?? active ?? { id: newId(), title: content.slice(0, 60), messages: [], createdAt: now, updatedAt: now };
    const withUser: Conversation = { ...conv, messages: [...conv.messages, userMsg], updatedAt: now };
    persist(withUser);
    setActiveId(withUser.id);
    setInput("");
    setBusy(true);
    setStreaming("");
    const ctrl = new AbortController();
    abort.current = ctrl;
    let acc = "";
    let failure: string | null = null;
    try {
      const res = await fetch("/api/lifeflow/ai/chat", {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: ctrl.signal,
        body: JSON.stringify({ messages: withUser.messages.filter((m) => !m.error).map((m) => ({ role: m.role, content: m.content })), context: share ? buildContext() : "" }),
      });
      if (!res.ok || !res.body) {
        const j = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(j?.error ?? "The assistant is unavailable right now.");
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const parts = buf.split("\n\n");
        buf = parts.pop() ?? "";
        for (const p of parts) {
          const line = p.split("\n").find((l) => l.startsWith("data: "));
          if (!line) continue;
          const ev = JSON.parse(line.slice(6)) as { type: string; text?: string; message?: string };
          if (ev.type === "delta" && ev.text) { acc += ev.text; setStreaming(acc); }
          else if (ev.type === "error") failure = ev.message ?? "The assistant could not complete that request.";
        }
      }
    } catch (e) {
      if (!ctrl.signal.aborted) failure = e instanceof Error ? e.message : "Something went wrong.";
    }
    const reply: ChatMessage | null = failure
      ? { id: newId(), role: "assistant", content: failure, at: nowIso(), error: true }
      : acc ? { id: newId(), role: "assistant", content: acc + (ctrl.signal.aborted ? "\n\n(stopped)" : ""), at: nowIso() } : null;
    if (reply) persist({ ...withUser, messages: [...withUser.messages, reply], updatedAt: nowIso() });
    setStreaming(null);
    setBusy(false);
    abort.current = null;
  };

  const retry = () => {
    if (!active) return;
    const last = [...active.messages].reverse().findIndex((m) => m.role === "user");
    if (last < 0) return;
    const idx = active.messages.length - 1 - last;
    const text = active.messages[idx].content;
    void send(text, { ...active, messages: active.messages.slice(0, idx) });
  };

  const copy = async (m: ChatMessage) => {
    try { await navigator.clipboard.writeText(m.content); setCopied(m.id); window.setTimeout(() => setCopied(null), 1500); } catch { setCopied(null); }
  };

  const ready = status.state === "ready" && status.configured;

  return (
    <div className="page">
      <PageHead eyebrow="Assistant" title="Ask for help"
        sub={status.state === "ready" && status.configured ? `Powered by ${status.provider} (${status.model}). Replies are AI-generated and can be wrong.` : "Your AI assistant"}
        actions={<Button icon="plus" onClick={() => { setActiveId(null); setInput(""); }}>New conversation</Button>} />

      {status.state === "loading" && <Glass><p className="page-sub">Checking the assistant…</p></Glass>}
      {status.state === "offline" && (
        <div className="banner banner--error" role="alert"><span className="grow"><strong>The assistant server can't be reached.</strong> Start the app with <code>npm run dev</code> (it runs the API alongside the page). Your conversations are still saved here.</span></div>
      )}
      {status.state === "ready" && !status.configured && (
        <Glass tone="strong" aria-labelledby="setup-h">
          <h2 className="section-title" id="setup-h">Set up the assistant</h2>
          <p className="page-sub" style={{ margin: "6px 0 10px" }}>The integration is built, but it needs an API key on the server. Nothing is sent anywhere until you add one, and the key never reaches the browser.</p>
          <ol className="rich"><li>Copy <code>.env.example</code> to <code>.env</code>.</li><li>Set <code>ANTHROPIC_API_KEY</code> to your key.</li><li>Restart the server (<code>npm run dev</code>).</li></ol>
          <p className="field-hint">Optional: <code>LIFEFLOW_MODEL</code> chooses the model. Providers are replaceable in <code>server/ai</code>.</p>
        </Glass>
      )}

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
                <h3>What would you like help with?</h3>
                <p>Pick a prompt or write your own.{ready ? "" : " Suggestions fill the box; sending needs the setup above."}</p>
                <div className="actions-row">
                  {SUGGESTIONS.map((s) => <Button key={s} size="sm" onClick={() => setInput(s)}>{s}</Button>)}
                </div>
              </div>
            ) : (
              <ul className="msgs">
                {messages.map((m, i) => (
                  <li key={m.id} className="msg" data-role={m.role} data-error={m.error ? true : undefined}>
                    <span className="eyebrow">{m.role === "user" ? "You" : "Assistant"}</span>
                    {m.role === "assistant" && !m.error ? <RichText text={m.content} /> : <p style={{ whiteSpace: "pre-wrap" }}>{m.content}</p>}
                    <div className="actions-row" style={{ justifyContent: "flex-start" }}>
                      {m.role === "assistant" && !m.error && <Button size="sm" variant="ghost" icon="copy" onClick={() => void copy(m)}>{copied === m.id ? "Copied" : "Copy"}</Button>}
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
            <label className="check" style={{ minHeight: 32 }}>
              <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} />
              <span>Share my schedule, tasks and homework titles with the assistant for these messages</span>
            </label>
            <div className="chat-row">
              <label className="sr-only" htmlFor="chat-box">Message</label>
              <textarea id="chat-box" className="input" rows={2} placeholder={ready ? "Ask anything…" : "Set up the assistant to send messages"} value={input} maxLength={8000}
                onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(input); } }} />
              {busy ? <Button onClick={() => abort.current?.abort()}>Stop</Button> : <Button variant="primary" type="submit" icon="send" disabled={!ready || !input.trim()}>Send</Button>}
            </div>
          </form>
        </Glass>
      </div>
    </div>
  );
}

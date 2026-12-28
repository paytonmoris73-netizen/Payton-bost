import { Router } from "express";
import { getProvider } from "./ai/index.js";
import type { ChatTurn } from "./ai/provider.js";
import { MODE_PROMPT, MODE_TOOLS, TOOLS, type Mode } from "./ai/tools.js";

export const lifeflowRouter = Router();

const MAX_MESSAGES = 30;
const MAX_CONTENT = 8_000;
const MAX_CONTEXT = 6_000;

const SYSTEM = `You are the assistant inside LifeFlow, a personal planner for schedules, tasks, notes, study and homework.
- Be clear, calm and concise. Prefer short paragraphs and simple lists.
- For schoolwork, teach: explain the idea step by step and check understanding. Do not just hand over final answers to graded work.
- You cannot change the user's data directly. You may only PROPOSE changes with the provided tools; the user reviews and accepts them. Never claim something was saved or changed.
- Only use the "User context" below for facts about the user's plans. If it is missing or does not cover the question, say you do not have that information. Never invent events, deadlines or tasks.
- If you are unsure, say so.`;

// Very small in-memory limiter: protects the API key from runaway loops on a single-process dev/small deploy.
const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 20;
}

/** Tells the client whether a provider is configured. Never returns secrets. */
lifeflowRouter.get("/ai/status", (_req, res) => {
  const p = getProvider();
  res.json({ configured: p.isConfigured(), provider: p.label, model: p.model });
});

lifeflowRouter.post("/ai/chat", async (req, res) => {
  const provider = getProvider();
  if (!provider.isConfigured()) {
    res.status(503).json({ error: `The assistant is not set up. Add the ${provider.label} API key to the server's .env file and restart the server.` });
    return;
  }
  if (limited(req.ip ?? "unknown")) {
    res.status(429).json({ error: "Too many requests. Please wait a minute and try again." });
    return;
  }

  const body = req.body as { messages?: unknown; context?: unknown; mode?: unknown };
  const mode: Mode = body.mode === "plan" || body.mode === "learn" || body.mode === "myday" ? body.mode : "talk";
  const raw = Array.isArray(body.messages) ? body.messages : [];
  const messages: ChatTurn[] = [];
  for (const m of raw.slice(-MAX_MESSAGES)) {
    if (typeof m !== "object" || m === null) continue;
    const { role, content } = m as { role?: unknown; content?: unknown };
    if ((role !== "user" && role !== "assistant") || typeof content !== "string" || !content.trim()) continue;
    messages.push({ role, content: content.slice(0, MAX_CONTENT) });
  }
  if (messages.length === 0 || messages[messages.length - 1].role !== "user") {
    res.status(400).json({ error: "Send at least one message, ending with a user message." });
    return;
  }
  // The API requires the conversation to start with a user turn.
  while (messages.length && messages[0].role !== "user") messages.shift();

  const context = typeof body.context === "string" ? body.context.slice(0, MAX_CONTEXT) : "";
  const base = `${SYSTEM}\n\n${MODE_PROMPT[mode]}`;
  const system = context ? `${base}\n\nUser context (shared by the user for this conversation):\n${context}` : base;

  res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive" });
  const send = (payload: Record<string, unknown>) => res.write(`data: ${JSON.stringify(payload)}\n\n`);
  const abort = new AbortController();
  res.on("close", () => {
    if (!res.writableEnded) abort.abort();
  });

  try {
    await provider.stream({
      system, messages, signal: abort.signal,
      tools: MODE_TOOLS[mode].map((n) => TOOLS[n]),
      onText: (text) => send({ type: "delta", text }),
      onToolUse: (name, input) => send({ type: "proposal", name, input }),
    });
    send({ type: "done" });
  } catch (err) {
    if (!abort.signal.aborted) {
      console.error("LifeFlow assistant error:", err instanceof Error ? err.message : err);
      send({ type: "error", message: "The assistant could not complete that request. Please try again." });
    }
  } finally {
    res.end();
  }
});

/** Reads text from an image the user chose to send. Images are processed in memory and never stored. */
lifeflowRouter.post("/ai/read-image", async (req, res) => {
  const provider = getProvider();
  if (!provider.isConfigured() || !provider.readImage) {
    res.status(503).json({ error: "Reading images needs the assistant to be set up with an API key on the server." });
    return;
  }
  if (limited(req.ip ?? "unknown")) {
    res.status(429).json({ error: "Too many requests. Please wait a minute and try again." });
    return;
  }
  const { data, mediaType } = (req.body ?? {}) as { data?: unknown; mediaType?: unknown };
  const types = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
  const type = types.find((t) => t === mediaType);
  if (typeof data !== "string" || !type || !/^[A-Za-z0-9+/=]+$/.test(data) || data.length > 7_000_000) {
    res.status(400).json({ error: "Send a JPEG, PNG, WebP or GIF image under about 5 MB." });
    return;
  }
  const abort = new AbortController();
  res.on("close", () => { if (!res.writableEnded) abort.abort(); });
  try {
    const text = await provider.readImage({
      data, mediaType: type, signal: abort.signal,
      instruction: "This is a photo of schoolwork. Transcribe the text and questions exactly as written, keeping question numbers. Do not solve anything or add commentary. If something is unreadable, write [unclear].",
    });
    res.json({ text });
  } catch (err) {
    if (!abort.signal.aborted) {
      console.error("LifeFlow image error:", err instanceof Error ? err.message : err);
      res.status(502).json({ error: "The image could not be read. Please try again." });
    }
  }
});

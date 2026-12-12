// Server-side AI flashcard generator (Vercel serverless function).
// Mirrors api/lesson.ts and api/tutor.ts's safety pattern exactly. The key lives
// ONLY in ANTHROPIC_API_KEY on the server. Without it, this returns 503 and the
// client shows an honest "can't generate right now" message — it never
// fabricates flashcards of its own (see src/flashcardApi.ts).
import Anthropic from "@anthropic-ai/sdk";

declare const process: { env: Record<string, string | undefined> };

const MODEL = process.env.TUTOR_MODEL || "claude-opus-5-5";
const MAX_TOPIC_CHARS = 200;
const MAX_NOTE_CHARS = 6000;
const RATE_LIMIT = 8; // requests per IP per minute — generation is heavier than a chat turn
const RATE_WINDOW_MS = 60_000;

const SYSTEM = `You write flashcard decks for Nook, a study app. Given either a topic or a block of source notes, produce a JSON object — and ONLY the JSON, no prose before or after.

Schema:
{
  "cards": [ { "front": "short question or term", "back": "concise, accurate answer" } ]
}

Rules: produce exactly the requested number of cards (clamp yourself to between 4 and 30 if asked for something outside that range). "front" is a short question, term, or prompt (under 100 characters) — never the full answer. "back" is the concise answer or definition (under 240 characters) — a complete fact, not a hint. When source notes are given, build the cards ONLY from facts actually present in those notes — do not add outside facts. When only a topic is given, be factually careful: if you are not confident about a specific date, statistic, or quote, phrase the card more generally rather than inventing specifics. Adapt depth and vocabulary to the given grade level. Vary the cards — don't ask the same fact twice.`;

const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) for (const k of hits.keys()) { hits.delete(k); break; }
  return recent.length > RATE_LIMIT;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

const str = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/[\r]+/g, "").trim().slice(0, n) : "");

export async function POST(request: Request): Promise<Response> {
  if (!process.env.ANTHROPIC_API_KEY) return json({ error: "AI is not configured on the server." }, 503);

  const origin = request.headers.get("origin");
  if (origin) {
    let sameSite = false;
    try {
      sameSite = new URL(origin).host === new URL(request.url).host;
    } catch {
      /* "null" or malformed origin */
    }
    if (!sameSite) return json({ error: "Forbidden" }, 403);
  }

  const ip = (request.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  if (limited(ip)) return json({ error: "Too many requests. Please wait a minute." }, 429);

  let payload: { mode?: unknown; topic?: unknown; notes?: unknown; subject?: unknown; grade?: unknown; count?: unknown };
  try {
    payload = await request.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const mode = payload?.mode === "notes" ? "notes" : "topic";
  const topic = str(payload?.topic, MAX_TOPIC_CHARS);
  const notes = str(payload?.notes, MAX_NOTE_CHARS);
  const subject = str(payload?.subject, 40);
  const grade = str(payload?.grade, 24);
  const countRaw = typeof payload?.count === "number" ? payload.count : Number(payload?.count);
  const count = Number.isFinite(countRaw) ? Math.min(30, Math.max(4, Math.round(countRaw))) : 10;

  if (mode === "notes" && !notes) return json({ error: "Paste some notes first" }, 400);
  if (mode === "topic" && !topic) return json({ error: "A topic is required" }, 400);

  const user =
    mode === "notes"
      ? `Build ${count} flashcards from these source notes only:\n\n${notes}\n\nSubject: ${subject || "General"}\nGrade level: ${grade || "unspecified"}\n\nProduce the flashcard JSON now.`
      : `Build ${count} flashcards on this topic: ${topic}\nSubject: ${subject || "General"}\nGrade level: ${grade || "unspecified"}\n\nProduce the flashcard JSON now.`;

  try {
    const client = new Anthropic(); // reads ANTHROPIC_API_KEY
    const res = await client.beta.messages.create(
      {
        model: MODEL,
        max_tokens: 3000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "low" },
        system: SYSTEM,
        messages: [{ role: "user", content: user }],
      },
      { timeout: 30_000 },
    );

    if (res.stop_reason === "refusal") {
      return json({ error: "Couldn't build flashcards for that." }, 422);
    }
    const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n").trim();
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return json({ error: "The flashcard generator returned something unexpected." }, 502);
    let parsed: unknown;
    try {
      parsed = JSON.parse(match[0]);
    } catch {
      return json({ error: "The flashcard generator returned invalid JSON." }, 502);
    }
    return json({ cards: (parsed as { cards?: unknown })?.cards });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: "The flashcard generator is busy right now. Try again shortly." }, 429);
    console.error("flashcards error:", e instanceof Error ? e.message : e);
    return json({ error: "The AI service had a problem." }, 502);
  }
}

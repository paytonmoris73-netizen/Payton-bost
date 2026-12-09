// Server-side AI visual-lesson generator (Vercel serverless function).
// Mirrors api/tutor.ts's safety pattern exactly. The key lives ONLY in
// ANTHROPIC_API_KEY on the server. Without it, this returns 503 and the app
// builds the lesson offline instead (src/lessonEngine.ts).
//
// Deliberately restricted output: the model may only emit text-based visual
// primitives (title / bullet / equation / label) — never free-form shapes or
// diagrams. A fabricated vector diagram of, say, a historical battle map
// would carry false visual authority; a text bullet carries exactly the same
// trust as the existing AI tutor's chat replies (same model, same honesty
// rules) and nothing more. Real geometric diagrams are reserved for the
// hand-authored, personally-verified flagship lessons in lessonEngine.ts.
import Anthropic from "@anthropic-ai/sdk";

declare const process: { env: Record<string, string | undefined> };

const MODEL = process.env.TUTOR_MODEL || "claude-opus-5-5";
const MAX_TOPIC_CHARS = 200;
const RATE_LIMIT = 8; // requests per IP per minute — lesson generation is heavier than a chat turn
const RATE_WINDOW_MS = 60_000;

const SYSTEM = `You write structured visual-lesson plans for Nook, a study app. Given a topic, grade level and subject, produce a JSON lesson plan — and ONLY the JSON, no prose before or after.

Schema:
{
  "sections": [
    {
      "title": "short section title",
      "narration": "1-4 sentences spoken aloud for this section — this IS the teaching content, write it carefully and accurately",
      "visuals": [ { "kind": "title" | "bullet" | "equation" | "label", "text": "short on-screen text" } ],
      "vocabulary": [ { "term": "string", "def": "string" } ],
      "knowledgeCheck": { "prompt": "string", "choices": ["string", "string", "string", "string"], "answer": "one of the choices, exactly", "explanation": "string" }
    }
  ],
  "takeaways": ["string", "string", "string"]
}

Rules: 3-5 sections. Each section's "visuals" has 2-5 entries, each "text" under 60 characters (these appear on a whiteboard, not a paragraph). "vocabulary" and "knowledgeCheck" are optional per section — include knowledgeCheck on at least one section. Only the LAST section needs a knowledgeCheck if you only add one. Be factually careful: if you are not confident about a specific fact, phrase the narration more generally rather than inventing specifics. Never invent dates, statistics, or quotes you are not confident about. Adapt depth and vocabulary to the given grade level.`;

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

  let payload: { topic?: unknown; subject?: unknown; grade?: unknown };
  try {
    payload = await request.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  const topic = str(payload?.topic, MAX_TOPIC_CHARS);
  if (!topic) return json({ error: "A topic is required" }, 400);
  const subject = str(payload?.subject, 40);
  const grade = str(payload?.grade, 24);

  const user = `Topic: ${topic}\nSubject: ${subject || "General"}\nGrade level: ${grade || "unspecified"}\n\nProduce the lesson plan JSON now.`;

  try {
    const client = new Anthropic(); // reads ANTHROPIC_API_KEY
    const res = await client.beta.messages.create(
      {
        model: MODEL,
        max_tokens: 4000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "low" },
        system: SYSTEM,
        messages: [{ role: "user", content: user }],
      },
      { timeout: 30_000 },
    );

    if (res.stop_reason === "refusal") {
      return json({ error: "Couldn't build a lesson for that topic." }, 422);
    }
    const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n").trim();
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return json({ error: "The lesson generator returned something unexpected." }, 502);
    let plan: unknown;
    try {
      plan = JSON.parse(match[0]);
    } catch {
      return json({ error: "The lesson generator returned invalid JSON." }, 502);
    }
    return json({ plan });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: "The lesson generator is busy right now. Try again shortly." }, 429);
    console.error("lesson error:", e instanceof Error ? e.message : e);
    return json({ error: "The AI service had a problem." }, 502);
  }
}

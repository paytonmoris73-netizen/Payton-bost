// Server-side AI food-photo recognition (Vercel serverless function).
// Takes one image, asks Gemini's vision model to identify the dish and estimate
// nutrition, and returns strict structured JSON. The Gemini key lives ONLY in
// GEMINI_API_KEY on the server and never reaches the browser. If this endpoint
// is missing, misconfigured or fails, the client falls back to manual entry —
// it never fabricates a result on its own.
declare const process: { env: Record<string, string | undefined> };

const MODEL = process.env.GEMINI_MODEL_VISION || process.env.GEMINI_MODEL || "gemini-flash-lite-latest";
const RATE_LIMIT = 10; // requests per IP per minute (vision calls cost more than chat)
const RATE_WINDOW_MS = 60_000;
const MAX_IMAGE_BYTES = 6_000_000; // ~6MB of base64, well above the client's resized photo
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

const SYSTEM =
  "You identify food in a photo and estimate its nutrition for a food-logging app. " +
  "Reply with ONLY a single JSON object, no markdown, no commentary, matching exactly: " +
  '{"name":string,"cal":number,"p":number,"c":number,"f":number,"confidence":number,"notes":string}. ' +
  "name is a short dish name (max 40 chars). cal/p(rotein)/c(arb)/f(at) are your best-guess totals for the " +
  "portion shown (grams for p/c/f, kcal for cal) — plausible ranges: cal 0-2000, p/c/f 0-200g each. " +
  "confidence is 0 to 1, how sure you are about the identification and portion size. " +
  "notes is one short sentence flagging anything uncertain (hidden oil, sauce, portion size) or empty string. " +
  "If the image doesn't clearly show food, set name to \"Unclear photo\" and confidence to 0. " +
  "Never add fields, never wrap the JSON in markdown, never explain yourself outside the JSON.";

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

function clampNum(v: unknown, lo: number, hi: number): number {
  const n = typeof v === "number" && isFinite(v) ? v : 0;
  return Math.max(lo, Math.min(hi, Math.round(n)));
}

export async function POST(request: Request): Promise<Response> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return json({ error: "AI is not configured on the server." }, 503);

  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) return json({ error: "Forbidden" }, 403);

  const ip = (request.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  if (limited(ip)) return json({ error: "Too many requests. Please wait a minute." }, 429);

  let payload: { image?: unknown; mime?: unknown };
  try { payload = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }

  const mime = typeof payload.mime === "string" ? payload.mime : "";
  if (!ALLOWED_MIME.has(mime)) return json({ error: "Unsupported image type" }, 400);

  const raw = payload.image;
  if (typeof raw !== "string" || !raw.length) return json({ error: "Missing image" }, 400);
  // Accept either a bare base64 string or a data: URL and normalise to bare base64.
  const b64 = raw.startsWith("data:") ? raw.slice(raw.indexOf(",") + 1) : raw;
  if (b64.length > MAX_IMAGE_BYTES || !/^[A-Za-z0-9+/]+=*$/.test(b64)) return json({ error: "Image too large or invalid" }, 400);

  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: "user", parts: [{ inlineData: { mimeType: mime, data: b64 } }, { text: "Identify this food and estimate its nutrition." }] }],
        generationConfig: { maxOutputTokens: 300, temperature: 0.2, responseMimeType: "application/json" },
      }),
      signal: AbortSignal.timeout(25_000),
    });
    if (res.status === 429) return json({ error: "The scanner is busy right now. Try again shortly." }, 429);
    if (!res.ok) return json({ error: "The AI service had a problem." }, 502);
    const data = await res.json();
    const text: string = (data?.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? "").join("");
    let parsed: Record<string, unknown>;
    try { parsed = JSON.parse(text); } catch { return json({ error: "Could not read the AI's answer." }, 502); }
    if (typeof parsed !== "object" || parsed === null) return json({ error: "Could not read the AI's answer." }, 502);

    const name = typeof parsed.name === "string" ? parsed.name.trim().slice(0, 40) : "";
    if (!name) return json({ error: "Could not identify the food." }, 502);
    const confidence = Math.max(0, Math.min(1, typeof parsed.confidence === "number" && isFinite(parsed.confidence) ? parsed.confidence : 0));
    const result = {
      name,
      cal: clampNum(parsed.cal, 0, 2000),
      p: clampNum(parsed.p, 0, 200),
      c: clampNum(parsed.c, 0, 200),
      f: clampNum(parsed.f, 0, 200),
      confidence,
      notes: typeof parsed.notes === "string" ? parsed.notes.trim().slice(0, 160) : "",
    };
    return json(result);
  } catch {
    return json({ error: "The AI took too long." }, 504);
  }
}

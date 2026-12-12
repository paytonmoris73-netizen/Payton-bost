/**
 * Client for the server AI flashcard path (api/flashcards.ts). Validates the
 * response defensively and throws on anything malformed, exactly like
 * lessonApi.ts — the caller falls back to an honest "couldn't generate"
 * message instead of rendering garbage or fabricating cards of its own.
 */
export class FlashcardApiError extends Error {}

export interface GeneratedCard {
  front: string;
  back: string;
}

export interface FlashcardGenInput {
  mode: "topic" | "notes";
  topic?: string;
  notes?: string;
  subjectName?: string;
  grade?: string;
  count?: number;
}

function str(v: unknown): string {
  if (typeof v !== "string") throw new FlashcardApiError("Expected a string");
  return v;
}

function validateCards(v: unknown): GeneratedCard[] {
  if (!Array.isArray(v) || v.length === 0) throw new FlashcardApiError("No flashcards came back");
  return v.map((item) => {
    if (!item || typeof item !== "object") throw new FlashcardApiError("Malformed flashcard");
    const c = item as Record<string, unknown>;
    const front = str(c.front).trim().slice(0, 200);
    const back = str(c.back).trim().slice(0, 400);
    if (!front || !back) throw new FlashcardApiError("A flashcard was missing a front or back");
    return { front, back };
  });
}

export async function fetchAiFlashcards(input: FlashcardGenInput): Promise<GeneratedCard[]> {
  const res = await fetch("/api/flashcards", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      mode: input.mode,
      topic: input.topic ?? "",
      notes: input.notes ?? "",
      subject: input.subjectName ?? "",
      grade: input.grade ?? "",
      count: input.count ?? 10,
    }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Request failed" }));
    throw new FlashcardApiError(typeof body?.error === "string" ? body.error : `Flashcard request failed (${res.status})`);
  }
  const body = await res.json();
  return validateCards(body?.cards);
}

/**
 * Client for the server AI lesson path (api/lesson.ts). Used only when
 * buildOfflineLesson() (lessonEngine.ts) returns null — i.e. the topic is
 * neither a flagship lesson, solvable math, nor backed by attached notes.
 *
 * The server is restricted to a fixed, safe visual vocabulary (title / bullet
 * / equation / label — see api/lesson.ts for why). This file validates the
 * response defensively and interprets it into real DrawActions with a real
 * timeline, exactly like the offline lessons. It never trusts the response's
 * shape blindly, and throws on anything malformed so the caller can fall back
 * to an honest "can't build this" message instead of rendering garbage.
 */
import { action, timeline, wordsToMs } from "./lessonEngine";
import { uid } from "./lib";
import type { Difficulty, LessonSection, QuizQuestion, VisualLesson } from "./types";

type NewLesson = Omit<VisualLesson, "id" | "createdAt">;

interface RawVisual { kind: string; text: string }
interface RawCheck { prompt: string; choices?: string[]; answer: string; explanation?: string }
interface RawSection { title: string; narration: string; visuals: RawVisual[]; vocabulary?: { term: string; def: string }[]; knowledgeCheck?: RawCheck }
interface RawPlan { sections: RawSection[]; takeaways: string[] }

class LessonApiError extends Error {}

function str(v: unknown): string {
  if (typeof v !== "string") throw new LessonApiError("Expected a string");
  return v;
}

function validatePlan(v: unknown): RawPlan {
  if (!v || typeof v !== "object") throw new LessonApiError("Malformed lesson plan");
  const obj = v as Record<string, unknown>;
  const rawSections = obj.sections;
  if (!Array.isArray(rawSections) || rawSections.length === 0) throw new LessonApiError("No sections in lesson plan");

  const sections: RawSection[] = rawSections.map((s) => {
    if (!s || typeof s !== "object") throw new LessonApiError("Malformed section");
    const sec = s as Record<string, unknown>;
    const visualsRaw = sec.visuals;
    if (!Array.isArray(visualsRaw)) throw new LessonApiError("Section missing visuals");
    const visuals: RawVisual[] = visualsRaw.map((item) => {
      if (!item || typeof item !== "object") throw new LessonApiError("Malformed visual");
      const vi = item as Record<string, unknown>;
      const kind = str(vi.kind);
      if (!["title", "bullet", "equation", "label"].includes(kind)) throw new LessonApiError(`Unknown visual kind: ${kind}`);
      return { kind, text: str(vi.text).slice(0, 80) };
    });
    let knowledgeCheck: RawCheck | undefined;
    if (sec.knowledgeCheck && typeof sec.knowledgeCheck === "object") {
      const kc = sec.knowledgeCheck as Record<string, unknown>;
      knowledgeCheck = {
        prompt: str(kc.prompt),
        answer: str(kc.answer),
        explanation: typeof kc.explanation === "string" ? kc.explanation : undefined,
        choices: Array.isArray(kc.choices) ? kc.choices.map(str) : undefined,
      };
    }
    let vocabulary: { term: string; def: string }[] | undefined;
    if (Array.isArray(sec.vocabulary)) {
      vocabulary = sec.vocabulary.map((item) => {
        const vo = item as Record<string, unknown>;
        return { term: str(vo.term), def: str(vo.def) };
      });
    }
    return { title: str(sec.title), narration: str(sec.narration), visuals, vocabulary, knowledgeCheck };
  });

  const takeaways = Array.isArray(obj.takeaways) ? obj.takeaways.map(str) : [];
  return { sections, takeaways };
}

function sectionFromRaw(raw: RawSection, subjectId: string | null, topic: string, difficulty: Difficulty): LessonSection {
  const t = timeline();
  const actions = raw.visuals.map((v, i) => {
    switch (v.kind) {
      case "title":
        return action("equation", t.place(900), 900, { x: 6, y: 10 + i * 14, text: v.text, fontSize: 5.5, color: "accent" });
      case "equation":
        return action("equation", t.place(800), 800, { x: 6, y: 10 + i * 14, text: v.text, fontSize: 4.2, color: "ink" });
      case "bullet":
        return action("label", t.place(450), 450, { x: 8, y: 10 + i * 10, text: `• ${v.text}`, fontSize: 3.4, color: i === 0 ? "accent" : "ink" });
      default: // "label"
        return action("label", t.place(400), 400, { x: 8, y: 10 + i * 10, text: v.text, fontSize: 3, color: "ink" });
    }
  });
  const section: LessonSection = {
    id: uid(),
    title: raw.title,
    narration: raw.narration,
    durationMs: Math.max(wordsToMs(raw.narration), t.cursor()),
    actions,
    vocabulary: raw.vocabulary,
  };
  if (raw.knowledgeCheck) {
    const kc = raw.knowledgeCheck;
    const check: QuizQuestion = {
      id: uid(),
      type: kc.choices && kc.choices.length > 0 ? "mcq" : "short",
      prompt: kc.prompt,
      choices: kc.choices,
      answer: kc.answer,
      explanation: kc.explanation ?? "",
      subjectId,
      topic,
      difficulty,
    };
    section.knowledgeCheck = check;
  }
  return section;
}

export async function fetchAiLesson(input: { topic: string; subjectId: string | null; subjectName?: string; grade?: string; difficulty?: Difficulty }): Promise<NewLesson> {
  const res = await fetch("/api/lesson", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ topic: input.topic, subject: input.subjectName ?? "", grade: input.grade ?? "" }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Request failed" }));
    throw new LessonApiError(typeof body?.error === "string" ? body.error : `Lesson request failed (${res.status})`);
  }
  const body = await res.json();
  const plan = validatePlan(body?.plan);
  const difficulty = input.difficulty ?? 2;
  const sections = plan.sections.map((s) => sectionFromRaw(s, input.subjectId, input.topic, difficulty));
  return {
    topic: input.topic,
    subjectId: input.subjectId,
    source: "ai",
    difficulty,
    sections,
    takeaways: plan.takeaways.length > 0 ? plan.takeaways : sections.map((s) => s.title),
  };
}

export { LessonApiError };

import type { ToolDef } from "./provider.js";

const category = { type: "string", enum: ["personal", "school", "work", "projects", "other"] };
const subject = { type: "string", enum: ["Mathematics", "Science", "English", "History", "Geography", "Languages", "Other"] };

export const TOOLS: Record<string, ToolDef> = {
  propose_plan: {
    name: "propose_plan",
    description:
      "Propose calendar events and/or tasks for the user to review. Nothing is saved until the user accepts. Use only times that fit around the existing events in the user context, leaving short breaks. Never propose changing or deleting existing events.",
    input_schema: {
      type: "object",
      properties: {
        summary: { type: "string", description: "One or two sentences explaining the plan and why it fits." },
        items: {
          type: "array",
          maxItems: 20,
          items: {
            type: "object",
            properties: {
              kind: { type: "string", enum: ["event", "task"] },
              title: { type: "string" },
              date: { type: "string", description: "YYYY-MM-DD in the user's time zone. For a task, its due date." },
              start: { type: "string", description: "HH:mm 24-hour. Required for events." },
              end: { type: "string", description: "HH:mm 24-hour. Required for events; after start." },
              category,
            },
            required: ["kind", "title", "date", "category"],
          },
        },
      },
      required: ["summary", "items"],
    },
  },
  propose_event_changes: {
    name: "propose_event_changes",
    description:
      "Propose moving or deleting EXISTING calendar events, using the event ids from the user context. The user must confirm each change; nothing is changed until they do. Only propose a change the user asked for, explain why, and prefer moving over deleting.",
    input_schema: {
      type: "object",
      properties: {
        summary: { type: "string" },
        changes: {
          type: "array",
          maxItems: 10,
          items: {
            type: "object",
            properties: {
              eventId: { type: "string", description: "The id shown as [id:...] in the user context." },
              action: { type: "string", enum: ["move", "delete"] },
              date: { type: "string", description: "New date YYYY-MM-DD (move only)." },
              start: { type: "string", description: "New start HH:mm (move only)." },
              end: { type: "string", description: "New end HH:mm (move only)." },
            },
            required: ["eventId", "action"],
          },
        },
      },
      required: ["summary", "changes"],
    },
  },
  propose_lesson: {
    name: "propose_lesson",
    description:
      "Propose a short structured lesson for the user to save as a note: a summary, 3 to 6 sections that build from basics to application, and practice questions. Keep it accurate and suited to the user's level; say when you are unsure.",
    input_schema: {
      type: "object",
      properties: {
        title: { type: "string" },
        subject,
        summary: { type: "string" },
        sections: { type: "array", maxItems: 8, items: { type: "object", properties: { heading: { type: "string" }, body: { type: "string" } }, required: ["heading", "body"] } },
        practice: { type: "array", maxItems: 8, items: { type: "string" } },
      },
      required: ["title", "subject", "summary", "sections", "practice"],
    },
  },
  propose_flashcards: {
    name: "propose_flashcards",
    description: "Propose a flashcard deck for the user to review and save. Base cards only on material the user provided or well-established facts. Keep each side short.",
    input_schema: {
      type: "object",
      properties: {
        title: { type: "string" },
        subject,
        cards: { type: "array", maxItems: 40, items: { type: "object", properties: { front: { type: "string" }, back: { type: "string" } }, required: ["front", "back"] } },
      },
      required: ["title", "subject", "cards"],
    },
  },
  propose_quiz: {
    name: "propose_quiz",
    description: "Propose a multiple-choice practice quiz for the user to review and save. Each question has 2 to 4 options and exactly one correct answer (zero-based index).",
    input_schema: {
      type: "object",
      properties: {
        title: { type: "string" },
        subject,
        questions: {
          type: "array",
          maxItems: 20,
          items: {
            type: "object",
            properties: { prompt: { type: "string" }, options: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 4 }, answer: { type: "integer", minimum: 0, maximum: 3 } },
            required: ["prompt", "options", "answer"],
          },
        },
      },
      required: ["title", "subject", "questions"],
    },
  },
};

export type Mode = "talk" | "plan" | "learn" | "myday";

export const MODE_TOOLS: Record<Mode, string[]> = {
  talk: [],
  plan: ["propose_plan", "propose_event_changes"],
  learn: ["propose_flashcards", "propose_quiz", "propose_lesson"],
  myday: [],
};

export const MODE_PROMPT: Record<Mode, string> = {
  talk: "Mode: Talk. A natural conversation. Answer directly and ask a short follow-up only if needed.",
  plan:
    "Mode: Plan. Help the user schedule what they describe. Do not invent details: if a duration, deadline or date is essential and missing, ask first. Check the events in the user context and avoid overlaps, leaving 10 to 15 minute buffers. Then call propose_plan so the user can review it; never say a plan has been saved, because only the user can accept it.  If no user context is provided, say you cannot see their schedule and ask them to turn on sharing.",
  learn:
    "Mode: Learn. You are a patient tutor. Teach step by step, check understanding with a question, and adapt to what the user says they find hard. When asked for a lesson, flashcards or a quiz, call the matching tool using only the provided material or well-established facts.",
  myday:
    "Mode: My Day. Give a short, useful briefing from the user context only: what is on today, what is due soon, and one or two sensible suggestions. If the context is empty, say there is nothing recorded rather than guessing.",
};

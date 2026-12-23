import Anthropic from "@anthropic-ai/sdk";
import type { Plan, PlanRequest, Task, UnstickRequest } from "../shared/types.js";

const MODEL = process.env.FOCUSDAY_MODEL || "claude-sonnet-5";

const PLAN_SYSTEM = `You are FocusDay, a planning coach for people with ADHD. The user pastes a messy brain-dump. You turn it into a realistic plan for TODAY.

Rules:
- Time estimates: people with ADHD underestimate. Pad your estimates by about 50%. Never schedule more than ~70% of the hours they have; leave buffer.
- Respect energy. low = at most 3 tasks, all gentle. ok = up to 5. high = up to 6, put the hardest task first.
- Start with one quick, easy win (5-10 minutes) to build momentum, unless energy is high and there is an urgent hard task.
- Every task gets a "firstStep": a tiny, concrete physical action under 2 minutes ("Open the email and read it", not "Work on email"). It must lower the cost of starting.
- Tasks that do not fit go in "parked" — as short strings, with no guilt. Never drop an item silently: every item from the dump is either a task or parked.
- Merge duplicates. Split vague blobs into one clear task. Titles start with a verb and are under 60 characters.
- Tone: warm, brief, never shaming or hype-y.

Respond with ONLY a JSON object, no markdown, in this exact shape:
{"summary": string (one friendly sentence about today's plan), "tasks": [{"title": string, "minutes": number, "firstStep": string}], "parked": [string], "tip": string (one short, practical focus tip tied to today's tasks)}`;

const UNSTICK_SYSTEM = `You help someone with ADHD who is stuck on a task. Break it into 3 to 5 tiny, concrete steps, each doable in under 5 minutes, starting with something almost effortless. Respond with ONLY a JSON object: {"steps": [string]}`;

function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("Model did not return JSON.");
  return JSON.parse(text.slice(start, end + 1));
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

let counter = 0;
const newId = () => `t${Date.now().toString(36)}${(counter++).toString(36)}`;

function clampMinutes(n: unknown): number {
  const v = Number(n);
  if (!Number.isFinite(v)) return 25;
  return Math.min(180, Math.max(5, Math.round(v / 5) * 5));
}

function str(v: unknown, fallback = ""): string {
  return typeof v === "string" && v.trim() ? v.trim() : fallback;
}

function normalizePlan(raw: unknown, demo: boolean): Plan {
  const r = (raw ?? {}) as Record<string, unknown>;
  const rawTasks = Array.isArray(r.tasks) ? r.tasks : [];
  const tasks: Task[] = rawTasks
    .map((t): Task | null => {
      const o = (t ?? {}) as Record<string, unknown>;
      const title = str(o.title);
      if (!title) return null;
      return {
        id: newId(),
        title,
        minutes: clampMinutes(o.minutes),
        firstStep: str(o.firstStep, "Open what you need and look at it for one minute."),
        done: false,
        skipped: false,
      };
    })
    .filter((t): t is Task => t !== null);
  if (tasks.length === 0) throw new Error("The plan came back empty.");
  return {
    date: today(),
    summary: str(r.summary, "Here's a realistic plan for today."),
    tasks,
    parked: Array.isArray(r.parked) ? r.parked.map((p) => str(p)).filter(Boolean) : [],
    tip: str(r.tip, "Start with the first tiny step. Momentum does the rest."),
    demo,
  };
}

/** Simple local planner used when no API key is configured, so the app is always usable. */
function demoPlan(req: PlanRequest): Plan {
  const items = req.dump
    .split(/\n|;|•|\d+\.\s/)
    .map((s) => s.replace(/^[-*\s]+/, "").trim())
    .filter((s) => s.length > 1);
  const maxTasks = req.energy === "low" ? 3 : req.energy === "ok" ? 5 : 6;
  const budget = req.hours * 60 * 0.7;
  const tasks: Task[] = [];
  const parked: string[] = [];
  let used = 0;
  // Quick wins first: shorter items build momentum.
  const sorted = [...items].sort((a, b) => a.length - b.length);
  for (const item of sorted) {
    const minutes = clampMinutes(Math.max(10, Math.min(60, item.length * 1.2)) * 1.5);
    if (tasks.length < maxTasks && used + minutes <= budget) {
      tasks.push({
        id: newId(),
        title: item.length > 60 ? item.slice(0, 57) + "…" : item[0].toUpperCase() + item.slice(1),
        minutes,
        firstStep: `Open or gather whatever you need for "${item.slice(0, 40)}" and look at it for one minute.`,
        done: false,
        skipped: false,
      });
      used += minutes;
    } else {
      parked.push(item);
    }
  }
  if (tasks.length === 0 && items.length > 0) {
    tasks.push({
      id: newId(),
      title: items[0].slice(0, 60),
      minutes: 25,
      firstStep: "Open what you need and look at it for one minute.",
      done: false,
      skipped: false,
    });
  }
  return {
    date: today(),
    summary: `Demo mode: ${tasks.length} task${tasks.length === 1 ? "" : "s"} that fit your ${req.hours} hours with room to breathe.`,
    tasks,
    parked,
    tip: "Add an API key to get a smarter plan with realistic time estimates.",
    demo: true,
  };
}

export async function makePlan(req: PlanRequest): Promise<Plan> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return demoPlan(req);

  const client = new Anthropic({ apiKey });
  const msg = await client.messages.create({
    model: MODEL,
    max_tokens: 2048,
    system: PLAN_SYSTEM,
    messages: [
      {
        role: "user",
        content: `Hours available today: ${req.hours}\nEnergy: ${req.energy}\n\nBrain dump:\n${req.dump}`,
      },
    ],
  });
  const text = msg.content.map((b) => (b.type === "text" ? b.text : "")).join("");
  return normalizePlan(extractJson(text), false);
}

export async function unstick(req: UnstickRequest): Promise<string[]> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return [
      `Stand up, take one breath, then: ${req.firstStep}`,
      "Set a timer for 5 minutes and do only that — you're allowed to stop after.",
      "Write down the very next physical action, even if it feels too small.",
    ];
  }
  const client = new Anthropic({ apiKey });
  const msg = await client.messages.create({
    model: MODEL,
    max_tokens: 512,
    system: UNSTICK_SYSTEM,
    messages: [{ role: "user", content: `Task: ${req.title}\nFirst step I planned: ${req.firstStep}` }],
  });
  const text = msg.content.map((b) => (b.type === "text" ? b.text : "")).join("");
  const raw = extractJson(text) as { steps?: unknown };
  const steps = Array.isArray(raw.steps) ? raw.steps.map((s) => str(s)).filter(Boolean) : [];
  if (steps.length === 0) throw new Error("No steps returned.");
  return steps.slice(0, 5);
}

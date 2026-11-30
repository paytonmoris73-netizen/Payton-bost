import { useState } from "react";
import Icon from "../components/Icon";
import { MEAL_PRESETS, WATER_GOAL, workoutById } from "../data";
import { useToday } from "../lib";
import {
  ACTIVITIES,
  CHALLENGES,
  GOALS,
  NUTRITION_GOALS,
  PLAN_WEEKS,
  SUPPORT_EMAIL,
  buildNutritionPlan,
  buildTrainingPlan,
  challengeStatus,
  mealSlots,
  planWeek,
  suggestDays,
  supportMailto,
  type Activity,
  type NutritionGoal,
  type PlanGoal,
} from "../premium";
import { allWorkouts, findWorkout, useApp, useNav } from "../store";
import type { Level } from "../types";

const TABS = ["Training", "Nutrition", "Challenges", "Support"] as const;
type Tab = (typeof TABS)[number];
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LEVELS: Level[] = ["Beginner", "Intermediate", "Advanced"];

function Pills<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)} className={`chip ${value === o.id ? "bg-luna text-black" : "bg-ink-2 text-white/60"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export default function Perks() {
  const [tab, setTab] = useState<Tab>("Training");
  return (
    <section className="space-y-4">
      <p className="eyebrow !text-moon">Your Premium tools</p>
      <div className="flex gap-1.5">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`chip flex-1 !px-1 ${tab === t ? "bg-luna text-black" : "bg-ink-2 text-white/60"}`}>
            {t}
          </button>
        ))}
      </div>
      {tab === "Training" && <TrainingPlanView />}
      {tab === "Nutrition" && <NutritionPlanView />}
      {tab === "Challenges" && <ChallengesView />}
      {tab === "Support" && <SupportView />}
    </section>
  );
}

/* ---------------- Training ---------------- */

function TrainingPlanView() {
  const plan = useApp((s) => s.trainingPlan);
  const logs = useApp((s) => s.logs);
  const setPlan = useApp((s) => s.setTrainingPlan);
  const startSession = useNav((s) => s.startSession);
  const today = useToday();
  const [editing, setEditing] = useState(false);
  const [goal, setGoal] = useState<PlanGoal>(plan?.goal ?? "general");
  const [level, setLevel] = useState<Level>(plan?.level ?? "Intermediate");
  const [days, setDays] = useState(plan?.days ?? suggestDays(logs));

  if (!plan || editing) {
    const suggested = suggestDays(logs);
    return (
      <div className="card space-y-5 p-5">
        <div>
          <h3 className="display text-[24px]">Build your plan</h3>
          <p className="mt-1 text-xs text-white/50">A {PLAN_WEEKS}-week programme that builds, peaks and deloads. It starts from how often you've actually been training.</p>
        </div>
        <div className="space-y-2">
          <p className="eyebrow">Goal</p>
          <Pills value={goal} options={GOALS} onChange={setGoal} label="Goal" />
          <p className="text-xs text-white/45">{GOALS.find((g) => g.id === goal)?.note}</p>
        </div>
        <div className="space-y-2">
          <p className="eyebrow">Experience</p>
          <Pills value={level} options={LEVELS.map((l) => ({ id: l, label: l }))} onChange={setLevel} label="Experience" />
        </div>
        <div className="space-y-2">
          <p className="eyebrow">Sessions per week · {days}</p>
          <input type="range" min={3} max={6} value={days} onChange={(e) => setDays(Number(e.target.value))} className="w-full accent-[#c9bbe8]" aria-label="Sessions per week" />
          <p className="text-xs text-white/45">Suggested from your recent training: {suggested}.</p>
        </div>
        <div className="flex gap-2">
          <button
            className="btn-primary flex-1"
            onClick={() => {
              setPlan(buildTrainingPlan(goal, days, level, today));
              setEditing(false);
            }}
          >
            {plan ? "Rebuild plan" : "Create plan"}
          </button>
          {plan && (
            <button className="btn-ghost" onClick={() => setEditing(false)}>
              Cancel
            </button>
          )}
        </div>
      </div>
    );
  }

  const info = planWeek(plan, today);
  const todayDow = new Date(`${today}T00:00:00`).getDay();
  return (
    <div className="space-y-4">
      <div className="card p-5">
        <p className="eyebrow">{info.done ? "Plan complete" : `Week ${info.week} of ${PLAN_WEEKS} · ${info.label}`}</p>
        <h3 className="display mt-2 text-[26px]">{GOALS.find((g) => g.id === plan.goal)?.label}</h3>
        <p className="mt-2 text-sm leading-relaxed text-white/60">{info.tip}</p>
        <div className="mt-4 flex gap-1" aria-hidden>
          {Array.from({ length: PLAN_WEEKS }, (_, i) => (
            <span key={i} className={`h-1 flex-1 rounded-full ${i + 1 < info.week ? "bg-moon" : i + 1 === info.week ? "bg-moon/60" : "bg-white/10"}`} />
          ))}
        </div>
      </div>

      <ul className="card divide-y divide-white/[0.07] overflow-hidden">
        {plan.schedule.map((id, dow) => {
          const w = id ? (findWorkout(id) ?? workoutById(id)) : undefined;
          return (
            <li key={dow} className="flex items-center gap-3 px-5 py-3.5">
              <span className={`w-9 text-xs ${dow === todayDow ? "font-semibold text-moon" : "text-white/45"}`}>{DAY_NAMES[dow]}</span>
              <span className="min-w-0 flex-1">
                <span className={`block text-sm ${w ? "font-medium" : "text-white/35"}`}>{w ? w.name : "Rest"}</span>
                {w && (
                  <span className="block text-xs text-white/45">
                    {w.minutes} min · {w.level}
                  </span>
                )}
              </span>
              {w && !info.done && (
                <button onClick={() => startSession(w.id)} className="chip bg-ink-2 !border-white/20 text-white/85" aria-label={`Start ${w.name}`}>
                  Start
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <button className="btn-ghost w-full" onClick={() => setEditing(true)}>
        {info.done ? "Build a new plan" : "Change plan"}
      </button>
    </div>
  );
}

/* ---------------- Nutrition ---------------- */

function NutritionPlanView() {
  const plan = useApp((s) => s.nutritionPlan);
  const latestWeight = useApp((s) => s.measurements[s.measurements.length - 1]?.weight);
  const setPlan = useApp((s) => s.setNutritionPlan);
  const setGoals = useApp((s) => s.setGoals);
  const calorieGoal = useApp((s) => s.calorieGoal);
  const proteinGoal = useApp((s) => s.proteinGoal);
  const carbGoal = useApp((s) => s.carbGoal);
  const fatGoal = useApp((s) => s.fatGoal);
  const [goal, setGoal] = useState<NutritionGoal>(plan?.goal ?? "maintain");
  const [activity, setActivity] = useState<Activity>(plan?.activity ?? "moderate");
  const [weight, setWeight] = useState(String(plan?.weight ?? (latestWeight ? Math.round(latestWeight) : "")));
  const [editing, setEditing] = useState(false);
  const [err, setErr] = useState("");

  if (!plan || editing) {
    return (
      <div className="card space-y-5 p-5">
        <div>
          <h3 className="display text-[24px]">Build your nutrition plan</h3>
          <p className="mt-1 text-xs text-white/50">Calorie and macro targets with a per-meal breakdown. These are estimates; adjust after two weeks based on how your weight trends.</p>
        </div>
        <div className="space-y-2">
          <p className="eyebrow">Goal</p>
          <Pills value={goal} options={NUTRITION_GOALS} onChange={setGoal} label="Goal" />
        </div>
        <div className="space-y-2">
          <p className="eyebrow">Activity outside workouts</p>
          <Pills value={activity} options={ACTIVITIES} onChange={setActivity} label="Activity" />
        </div>
        <div className="space-y-2">
          <label className="eyebrow" htmlFor="plan-weight">
            Body weight (lbs)
          </label>
          <input id="plan-weight" className="input" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="e.g. 165" />
          {err && <p className="text-xs text-red-300">{err}</p>}
        </div>
        <div className="flex gap-2">
          <button
            className="btn-primary flex-1"
            onClick={() => {
              const w = Number(weight);
              if (!Number.isFinite(w) || w < 80 || w > 500) return setErr("Enter a weight between 80 and 500 lbs.");
              setErr("");
              setPlan(buildNutritionPlan(goal, activity, w));
              setEditing(false);
            }}
          >
            {plan ? "Update plan" : "Create plan"}
          </button>
          {plan && (
            <button className="btn-ghost" onClick={() => setEditing(false)}>
              Cancel
            </button>
          )}
        </div>
      </div>
    );
  }

  const applied = calorieGoal === plan.calories && proteinGoal === plan.protein && carbGoal === plan.carbs && fatGoal === plan.fat;
  const slots = mealSlots(plan, MEAL_PRESETS);
  return (
    <div className="space-y-4">
      <div className="card p-5">
        <p className="eyebrow">Daily target</p>
        <p className="display mt-2 text-[44px] tabular-nums">
          {plan.calories.toLocaleString()} <span className="text-base text-white/45">kcal</span>
        </p>
        <div className="mt-3 grid grid-cols-3 divide-x divide-white/[0.07] text-center">
          <Macro label="Protein" value={plan.protein} />
          <Macro label="Carbs" value={plan.carbs} />
          <Macro label="Fat" value={plan.fat} />
        </div>
        <button
          className="btn-primary mt-5 w-full"
          disabled={applied}
          onClick={() => setGoals({ calorieGoal: plan.calories, proteinGoal: plan.protein, carbGoal: plan.carbs, fatGoal: plan.fat })}
        >
          {applied ? "Applied to your goals" : "Use as my daily goals"}
        </button>
      </div>

      <ul className="card divide-y divide-white/[0.07] overflow-hidden">
        {slots.map((s) => (
          <li key={s.name} className="flex items-center justify-between gap-3 px-5 py-3.5">
            <span>
              <span className="block text-sm font-medium">{s.name}</span>
              <span className="block text-xs text-white/45">Try: {s.suggestion}</span>
            </span>
            <span className="text-right text-sm tabular-nums text-white/70">
              {s.calories} kcal
              <span className="block text-xs text-white/40">{s.protein} g protein</span>
            </span>
          </li>
        ))}
      </ul>

      <button className="btn-ghost w-full" onClick={() => setEditing(true)}>
        Change plan
      </button>
      <p className="text-center text-[11px] text-white/30">General guidance, not medical advice. Speak to a professional about medical conditions.</p>
    </div>
  );
}

function Macro({ label, value }: { label: string; value: number }) {
  return (
    <div className="px-2">
      <div className="display text-[24px] tabular-nums">{value} g</div>
      <div className="text-[11px] text-white/45">{label}</div>
    </div>
  );
}

/* ---------------- Challenges ---------------- */

function ChallengesView() {
  const joined = useApp((s) => s.challenges);
  const logs = useApp((s) => s.logs);
  const meals = useApp((s) => s.meals);
  const water = useApp((s) => s.water);
  const proteinGoal = useApp((s) => s.proteinGoal);
  const custom = useApp((s) => s.customWorkouts);
  const join = useApp((s) => s.joinChallenge);
  const leave = useApp((s) => s.leaveChallenge);
  const today = useToday();
  const categoryOf = (id: string) => [...custom, ...allWorkouts()].find((w) => w.id === id)?.category;

  return (
    <ul className="space-y-3">
      {CHALLENGES.map((c) => {
        const startedOn = joined[c.id];
        const st = startedOn ? challengeStatus(c, startedOn, today, { logs, meals, water, proteinGoal, waterGoal: WATER_GOAL, categoryOf }) : null;
        const pct = st ? Math.min(100, Math.round((st.progress / st.target) * 100)) : 0;
        return (
          <li key={c.id} className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold">{c.name}</h3>
                <p className="mt-1 text-xs text-white/50">{c.blurb}</p>
              </div>
              {st?.complete && (
                <span className="flex items-center gap-1 text-[11px] font-medium text-lime-luna">
                  <Icon name="check" size={13} /> Complete
                </span>
              )}
            </div>
            {st ? (
              <>
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${c.name} progress`}>
                  <div className="h-full rounded-full bg-moon transition-all" style={{ width: `${pct}%` }} />
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-white/50">
                  <span>
                    {st.progress} / {st.target} {c.unit}
                  </span>
                  <span>{st.ended ? "Ended" : `${st.daysLeft} day${st.daysLeft === 1 ? "" : "s"} left`}</span>
                </div>
                <div className="mt-3 flex gap-2">
                  {st.ended && (
                    <button className="btn-ghost flex-1 !py-2" onClick={() => join(c.id, today)}>
                      Try again
                    </button>
                  )}
                  <button className="text-xs text-white/40 underline" onClick={() => leave(c.id)}>
                    {st.ended ? "Remove" : "Leave"}
                  </button>
                </div>
              </>
            ) : (
              <button className="btn-ghost mt-4 w-full !py-2" onClick={() => join(c.id, today)}>
                Join · {c.days} days
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/* ---------------- Priority support ---------------- */

const TOPICS = ["Billing", "Bug report", "Training or nutrition help", "Something else"];

function SupportView() {
  const name = useApp((s) => s.name);
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const text = message.trim();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`[Priority] ${topic}\n\n${text}\n\nFrom: ${name} (Lunor Premium)`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* clipboard unavailable: the text stays in the box for manual copying */
    }
  };

  return (
    <div className="card space-y-4 p-5">
      <div>
        <h3 className="display text-[24px]">Priority support</h3>
        <p className="mt-1 text-xs text-white/50">Premium messages are flagged for priority, so they're read first.</p>
      </div>
      <div className="space-y-2">
        <p className="eyebrow">Topic</p>
        <Pills value={topic} options={TOPICS.map((t) => ({ id: t, label: t }))} onChange={setTopic} label="Topic" />
      </div>
      <textarea className="input min-h-[120px] resize-y" maxLength={2000} placeholder="How can we help?" value={message} onChange={(e) => setMessage(e.target.value)} aria-label="Your message" />
      {SUPPORT_EMAIL ? (
        <a
          href={text ? supportMailto(topic, text, name) : undefined}
          aria-disabled={!text}
          className={`btn-primary w-full ${text ? "" : "pointer-events-none opacity-40"}`}
        >
          Email support
        </a>
      ) : (
        <>
          <button className="btn-primary w-full disabled:opacity-40" disabled={!text} onClick={copy}>
            {copied ? "Copied" : "Copy message"}
          </button>
          <p className="text-[11px] text-white/35">No support inbox is connected to this build yet, so messages can't be sent from here. Copy it and send it to the team directly.</p>
        </>
      )}
    </div>
  );
}

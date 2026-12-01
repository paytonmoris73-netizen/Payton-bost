import { useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import Icon from "../components/Icon";
import { LogoMark } from "../components/Logo";
import Rings from "../components/Rings";
import { WEEK_PLAN, WORKOUTS, workoutById } from "../data";
import { hasPremium } from "../payments";
import { planSlot, planWeek } from "../premium";
import { dailyChallenges, levelInfo, quoteForToday, totalXp, trainedDays, weeklyChallenge, type Challenge, type ChallengeCtx } from "../gamify";
import { computeStreak, daysAgo, dayKey, fmtDay, greeting, useToday } from "../lib";
import { findWorkout, useApp, useNav } from "../store";
import type { WidgetId } from "../types";

const planFor = (key: string) => workoutById(WEEK_PLAN[new Date(`${key}T00:00:00`).getDay()])!;

export default function Home() {
  // Only the fields this screen reads, so unrelated changes (chat, billing history) don't re-render it.
  const { name, logs, dailyActiveGoal, meals, journal, water, bonusXp, widgetOrder, hiddenWidgets, trainingPlan, subscription } = useApp(
    useShallow((s) => ({ name: s.name, logs: s.logs, dailyActiveGoal: s.dailyActiveGoal, meals: s.meals, journal: s.journal, water: s.water, bonusXp: s.bonusXp, widgetOrder: s.widgetOrder, hiddenWidgets: s.hiddenWidgets, trainingPlan: s.trainingPlan, subscription: s.subscription })),
  );
  const startSession = useNav((s) => s.startSession);
  const go = useNav((s) => s.go);

  const today = useToday();
  // History-sized work, done once per change rather than on every render.
  const { todayLogs, active, streak, lv } = useMemo(() => {
    const t = logs.filter((l) => l.date === today);
    return { todayLogs: t, active: t.reduce((s, l) => s + l.minutes, 0), streak: computeStreak(logs.map((l) => l.date)), lv: levelInfo(totalXp(logs, bonusXp)) };
  }, [logs, today, bonusXp]);
  const premium = hasPremium(subscription, today);
  const activePlan = premium && trainingPlan && !planWeek(trainingPlan, today).done ? trainingPlan : null;
  const planId = activePlan ? planSlot(activePlan, today) : null;
  const rest = activePlan !== null && planId === null;
  const planned =
    (planId ? (findWorkout(planId) ?? workoutById(planId)) : undefined) ?? workoutById(rest ? "mobility-flow" : WEEK_PLAN[new Date(`${today}T00:00:00`).getDay()])!;
  const doneToday = todayLogs.some((l) => l.workoutId === planned.id);
  const quick = [...WORKOUTS].sort((a, b) => a.minutes - b.minutes)[0];
  const dateLine = new Date(`${today}T00:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const cctx: ChallengeCtx = { today, logs, meals, journal, water };

  const widgets: Record<WidgetId, React.ReactNode> = {
    motivation: (
      <section key="motivation" className="px-1">
        <p className="eyebrow">Today's thought</p>
        <p className="display mt-2 text-[24px] italic text-luna-light">{quoteForToday(today)}</p>
      </section>
    ),
    rings: (
      <section key="rings" className="card flex items-center gap-5 p-5">
        <Rings
          rings={[
            { label: "Move", value: active, max: dailyActiveGoal, color: "rgb(var(--luna))" },
            { label: "Train", value: todayLogs.length, max: 1, color: "#9fd3b4" },
            { label: "Consistency", value: trainedDays(logs, 7), max: 4, color: "#e6dcc8" },
          ]}
        />
        <ul className="flex-1 space-y-2.5 text-sm">
          <Legend color="rgb(var(--luna))" label="Move" value={`${active} / ${dailyActiveGoal} min`} />
          <Legend color="#9fd3b4" label="Train" value={todayLogs.length ? "Done" : "Not yet"} />
          <Legend color="#e6dcc8" label="Week" value={`${trainedDays(logs, 7)} / 4 days`} />
        </ul>
      </section>
    ),
    challenges: <Challenges key="challenges" ctx={cctx} />,
    week: (
      <section key="week">
        <p className="eyebrow mb-3">This week</p>
        <div className="card flex justify-between px-4 py-4">
          {Array.from({ length: 7 }, (_, n) => {
            const key = daysAgo(6 - n);
            const done = logs.some((l) => l.date === key);
            const label = new Date(`${key}T00:00:00`).toLocaleDateString("en-US", { weekday: "narrow" });
            return (
              <div key={key} className="flex flex-col items-center gap-2" aria-label={`${key}${done ? ", trained" : ""}`}>
                <span className="text-[10px] text-white/40">{label}</span>
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-xs ${
                    done ? "bg-luna text-black" : "border border-white/12 text-white/30"
                  } ${key === today ? "ring-1 ring-luna-light ring-offset-2 ring-offset-[#121117]" : ""}`}
                >
                  {done ? <Icon name="check" size={14} /> : new Date(`${key}T00:00:00`).getDate()}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    ),
    upcoming: (
      <section key="upcoming">
        <p className="eyebrow mb-3">Coming up</p>
        <ul className="card divide-y divide-white/[0.07] overflow-hidden">
          {[1, 2, 3].map((n) => {
            const d = new Date();
            d.setDate(d.getDate() + n);
            const w = planFor(dayKey(d));
            return (
              <li key={n}>
                <button onClick={() => startSession(w.id)} className="flex w-full items-center justify-between px-5 py-3.5 text-left hover:bg-white/[0.02]">
                  <span>
                    <span className="block text-sm font-medium">{w.name}</span>
                    <span className="block text-xs text-white/45">
                      {n === 1 ? "Tomorrow" : d.toLocaleDateString("en-US", { weekday: "long" })} · {w.minutes} min
                    </span>
                  </span>
                  <Icon name="chevR" size={16} className="text-white/25" />
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    ),
    recent: (
      <section key="recent">
        <p className="eyebrow mb-3">Recent activity</p>
        {logs.length === 0 ? (
          <div className="card p-5 text-sm text-white/45">No sessions yet. Your first one will appear here.</div>
        ) : (
          <ul className="card divide-y divide-white/[0.07] overflow-hidden">
            {[...logs].reverse().slice(0, 3).map((l) => (
              <li key={l.id} className="flex items-center justify-between px-5 py-4">
                <div>
                  <p className="text-sm font-medium">{l.name}</p>
                  <p className="mt-0.5 text-xs text-white/45">
                    {fmtDay(l.date)} · {l.minutes} min
                  </p>
                </div>
                <span className="text-sm tabular-nums text-white/70">{l.calories} kcal</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    ),
  };

  return (
    <div className="animate-fade-up pt-safe space-y-8 px-6">
      <header>
        <div className="flex items-center justify-between">
          <LogoMark size={22} />
          <button onClick={() => go("profile", "rewards")} className="eyebrow flex items-center gap-2">
            {streak > 0 && <span>{streak}-day streak ·</span>}
            <span>Lv {lv.level}</span>
          </button>
        </div>
        <p className="eyebrow mt-8">{dateLine}</p>
        <h1 className="display mt-2 text-[40px]">
          {greeting()},
          <br />
          <span className="italic text-luna-light">{name}</span>
        </h1>
      </header>

      <section className="card p-6">
        <div className="flex items-center justify-between">
          <p className="eyebrow">{rest ? "Rest day · optional recovery" : activePlan ? "Today's session · your plan" : "Today's session"}</p>
          {doneToday && (
            <span className="flex items-center gap-1 text-[11px] font-medium text-lime-luna">
              <Icon name="check" size={13} /> Completed
            </span>
          )}
        </div>
        <h2 className="display mt-3 text-[32px]">{planned.name}</h2>
        <p className="mt-2 text-sm text-white/50">
          {planned.minutes} minutes · {planned.level} · {planned.exercises.length} exercises
        </p>
        <div className="mt-6 flex gap-3">
          <button onClick={() => startSession(planned.id)} className="btn-primary flex-1">
            {doneToday ? "Train again" : "Begin session"}
          </button>
          <button onClick={() => startSession(quick.id)} className="btn-ghost" aria-label={`Quick start: ${quick.name}, ${quick.minutes} minutes`}>
            Quick {quick.minutes}
          </button>
        </div>
      </section>

      {widgetOrder.filter((id) => !hiddenWidgets.includes(id)).map((id) => widgets[id])}

      {!premium && (
        <section className="card p-5">
          <p className="eyebrow !text-moon">Lunor Premium</p>
          <p className="mt-2 text-sm text-white/60">Adaptive training plans, nutrition targets and challenges.</p>
          <button onClick={() => go("profile", "premium")} className="btn-ghost mt-4 w-full !py-2.5">
            See Premium
          </button>
        </section>
      )}
    </div>
  );
}

function Legend({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <li className="flex items-center gap-2.5">
      <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
      <span className="flex-1 text-white/55">{label}</span>
      <span className="tabular-nums">{value}</span>
    </li>
  );
}

function ChallengeRow({ k, c, ctx }: { k: string; c: Challenge; ctx: ChallengeCtx }) {
  const claimed = useApp((s) => s.claimed.includes(k));
  const claim = useApp((s) => s.claimChallenge);
  const [v, max] = c.progress(ctx);
  const done = v >= max;
  return (
    <li className="flex items-center gap-3 px-5 py-3.5">
      <div className="flex-1">
        <p className="text-sm">{c.title}</p>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
          <div className="glow-fill h-full" style={{ width: `${Math.min(100, (v / max) * 100)}%` }} />
        </div>
      </div>
      {claimed ? (
        <span className="text-[11px] text-lime-luna">+{c.xp} XP</span>
      ) : (
        <button disabled={!done} onClick={() => claim(k, c.xp)} className={`chip ${done ? "bg-luna text-black" : "text-white/35"}`}>
          {done ? `Claim ${c.xp} XP` : `${Math.min(v, max)}/${max}`}
        </button>
      )}
    </li>
  );
}

function Challenges({ ctx }: { ctx: ChallengeCtx }) {
  const daily = dailyChallenges(ctx.today);
  const weekly = weeklyChallenge(ctx.today);
  return (
    <section>
      <p className="eyebrow mb-3">Challenges</p>
      <ul className="card divide-y divide-white/[0.07] overflow-hidden">
        {daily.map((d) => (
          <ChallengeRow key={d.key} k={d.key} c={d.c} ctx={ctx} />
        ))}
        <li className="bg-white/[0.02] px-5 pb-0 pt-3 text-[10px] uppercase tracking-[0.18em] text-white/35">This week</li>
        <ChallengeRow k={weekly.key} c={weekly.c} ctx={ctx} />
      </ul>
    </section>
  );
}

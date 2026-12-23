import { useEffect, useState } from "react";
import type { Plan, PlanRequest } from "../shared/types";
import { requestPlan } from "./api";
import { currentStreak, loadPlan, markDayActive, savePlan } from "./storage";
import BrainDump from "./components/BrainDump";
import PlanView from "./components/PlanView";
import FocusMode from "./components/FocusMode";

export default function App() {
  const [plan, setPlan] = useState<Plan | null>(() => loadPlan());
  const [focusId, setFocusId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [streak, setStreak] = useState(() => currentStreak());

  useEffect(() => savePlan(plan), [plan]);

  function update(id: string, patch: Partial<Plan["tasks"][number]>) {
    setPlan((p) => p && { ...p, tasks: p.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
  }

  function complete(id: string, done: boolean) {
    update(id, { done, skipped: false });
    if (done) {
      markDayActive();
      setStreak(currentStreak());
    }
  }

  // After finishing/skipping, move to the next open task, or back to the plan.
  function advance(fromId: string) {
    if (!plan) return;
    const open = plan.tasks.filter((t) => t.id !== fromId && !t.done && !t.skipped);
    const later = open.find((t) => plan.tasks.indexOf(t) > plan.tasks.findIndex((x) => x.id === fromId));
    setFocusId((later ?? open[0])?.id ?? null);
  }

  async function build(req: PlanRequest) {
    setBusy(true);
    setError(null);
    try {
      setPlan(await requestPlan(req));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const focusTask = plan?.tasks.find((t) => t.id === focusId);

  return (
    <main className="app">
      <header className="brand">
        <span className="logo" aria-hidden="true" />
        <div>
          <h1>
            Focus<span>Day</span>
          </h1>
          <p className="muted">Turn the chaos in your head into a day you can actually finish.</p>
        </div>
      </header>

      {!plan && <BrainDump busy={busy} error={error} onSubmit={build} />}

      {plan && focusTask && (
        <FocusMode
          task={focusTask}
          index={plan.tasks.indexOf(focusTask)}
          total={plan.tasks.length}
          onExit={() => setFocusId(null)}
          onDone={() => {
            complete(focusTask.id, true);
            advance(focusTask.id);
          }}
          onSkip={() => {
            update(focusTask.id, { skipped: true });
            advance(focusTask.id);
          }}
          onSteps={(steps) => update(focusTask.id, { steps })}
        />
      )}

      {plan && !focusTask && (
        <PlanView
          plan={plan}
          streak={streak}
          onFocus={setFocusId}
          onToggle={(id) => complete(id, !plan.tasks.find((t) => t.id === id)!.done)}
          onReset={() => {
            if (confirm("Discard today's plan and start over?")) {
              setPlan(null);
              setFocusId(null);
            }
          }}
        />
      )}
    </main>
  );
}

import { memo, useMemo, useState } from "react";
import Icon from "../components/Icon";
import { WORKOUTS } from "../data";
import { useApp, useNav } from "../store";
import { confirmAsk, useUi } from "../ui";
import type { Category, Exercise, Workout } from "../types";
import WorkoutBuilder from "./WorkoutBuilder";

const FILTERS: ("For You" | Category)[] = ["For You", "Strength", "Cardio", "Mobility"];

const target = (e: Exercise) => (e.reps ? `${e.sets} × ${e.reps}` : `${e.sets} × ${e.seconds}s`);
const iconFor = (w: Workout) => (w.category === "Cardio" ? "flame" : w.category === "Mobility" ? "target" : "dumbbell");

export default function Workouts() {
  const detailId = useNav((s) => s.detailId);
  const openDetail = useNav((s) => s.openDetail);
  const startSession = useNav((s) => s.startSession);
  const custom = useApp((s) => s.customWorkouts);
  const addCustom = useApp((s) => s.addCustomWorkout);
  const deleteCustom = useApp((s) => s.deleteCustomWorkout);
  // Filter lives in a tiny UI store so it survives switching tabs.
  const filter = useUi((s) => s.trainFilter) as (typeof FILTERS)[number];
  const setFilter = (f: (typeof FILTERS)[number]) => useUi.getState().set({ trainFilter: f });
  const [building, setBuilding] = useState(false);

  const { mine, featured, rest } = useMemo(() => {
    const match = (w: Workout) => filter === "For You" || w.category === filter;
    const [featured, ...rest] = WORKOUTS.filter(match);
    return { mine: custom.filter(match), featured, rest };
  }, [filter, custom]);

  if (building) {
    return (
      <WorkoutBuilder
        onClose={() => setBuilding(false)}
        onSave={(w) => {
          addCustom(w);
          setBuilding(false);
          openDetail(w.id);
        }}
      />
    );
  }

  const detail = detailId ? [...custom, ...WORKOUTS].find((w) => w.id === detailId) : undefined;
  if (detail) {
    return (
      <Detail
        w={detail}
        onBack={() => openDetail(null)}
        onStart={() => startSession(detail.id)}
        onDelete={
          detail.custom
            ? async () => {
                if (await confirmAsk({ title: `Delete "${detail.name}"?`, message: "This can't be undone.", confirm: "Delete", danger: true })) {
                  deleteCustom(detail.id);
                  openDetail(null);
                }
              }
            : undefined
        }
      />
    );
  }

  return (
    <div className="animate-fade-up pt-safe space-y-5 px-5">
      <h1 className="display text-[40px]">Train</h1>

      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`chip shrink-0 ${filter === f ? "bg-luna text-black" : "bg-ink-2 text-white/70"}`}
          >
            {f}
          </button>
        ))}
      </div>

      <button onClick={() => setBuilding(true)} className="btn-ghost w-full">
        <Icon name="plus" size={16} /> Create a workout
      </button>

      {mine.length > 0 && (
        <section>
          <h2 className="eyebrow mb-3">Your workouts</h2>
          <ul className="space-y-2.5">
            {mine.map((w) => (
              <Row key={w.id} w={w} onOpen={openDetail} />
            ))}
          </ul>
        </section>
      )}

      {featured && (
        <button
          onClick={() => openDetail(featured.id)}
          className="card relative block w-full overflow-hidden p-6 text-left"
        >
          <span className="eyebrow">Featured</span>
          <h2 className="display mb-2 mt-3 text-[32px]">{featured.name}</h2>
          <p className="text-sm text-white/60">
            {featured.minutes} min · {featured.level}
          </p>
          <span className="btn-primary mt-4 w-full">
            View session
          </span>
        </button>
      )}

      <section>
        <h2 className="eyebrow mb-3">{filter === "For You" ? "Library" : filter}</h2>
        <ul className="space-y-2.5 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
          {rest.map((w) => (
            <Row key={w.id} w={w} onOpen={openDetail} />
          ))}
        </ul>
      </section>
    </div>
  );
}

const Row = memo(function Row({ w, onOpen }: { w: Workout; onOpen: (id: string) => void }) {
  return (
    <li className="lazy-row">
      <button onClick={() => onOpen(w.id)} className="card flex w-full items-center gap-3 p-3 text-left">
        <span className="gloss-tile flex h-12 w-12 shrink-0 items-center justify-center rounded-xl">
          <Icon name={iconFor(w)} size={24} />
        </span>
        <span className="flex-1">
          <span className="block text-sm font-medium">{w.name}</span>
          <span className="block text-xs text-white/50">
            {w.minutes} min · {w.level}
          </span>
        </span>
        <Icon name="chevR" size={18} className="text-white/40" />
      </button>
    </li>
  );
});

function Detail({ w, onBack, onStart, onDelete }: { w: Workout; onBack: () => void; onStart: () => void; onDelete?: () => void }) {
  return (
    <div className="animate-fade-up pt-safe px-5">
      <button onClick={onBack} className="mb-4 flex items-center gap-1 text-sm text-white/60">
        <Icon name="chevL" size={18} /> Back
      </button>
      <h1 className="display text-[38px]">{w.name}</h1>
      <p className="mt-1 text-sm text-white/60">{w.focus}</p>
      <div className="mt-4 flex gap-2 text-xs font-semibold">
        <span className="chip bg-ink-2">{w.minutes} min</span>
        <span className="chip bg-ink-2">{w.level}</span>
        <span className="chip bg-ink-2">~{Math.round(w.minutes * w.kcalPerMin)} kcal</span>
      </div>

      <h2 className="eyebrow mb-3 mt-6">Exercises ({w.exercises.length})</h2>
      <ol className="space-y-2">
        {w.exercises.map((e, i) => (
          <li key={e.name + i} className="card flex items-center gap-3 p-3">
            <span className="gloss-tile flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-serif text-base">{i + 1}</span>
            <span className="flex-1 text-sm font-semibold">{e.name}</span>
            <span className="text-sm text-white/60">{target(e)}</span>
          </li>
        ))}
      </ol>

      <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-10 mt-6">
        <button onClick={onStart} className="btn-primary w-full py-4 text-base shadow-lg shadow-black/50">
          Begin session
        </button>
      </div>

      {onDelete && (
        <button onClick={onDelete} className="mx-auto mt-4 flex items-center gap-1 text-xs text-white/40 underline">
          <Icon name="trash" size={12} /> Delete this workout
        </button>
      )}
    </div>
  );
}

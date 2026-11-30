import { useState } from "react";
import Icon from "../components/Icon";
import Modal from "../components/Modal";
import { EXERCISE_LIBRARY } from "../data";
import { EXERCISE_INFO } from "../exerciseInfo";
import { alternativesFor } from "../lunarAi";

const GROUPS = ["All", ...Array.from(new Set(EXERCISE_LIBRARY.map((e) => e.group)))];

export function ExerciseModal({ name, onClose }: { name: string; onClose: () => void }) {
  const info = EXERCISE_INFO[name];
  const group = EXERCISE_LIBRARY.find((e) => e.name === name)?.group;
  return (
    <Modal title={name} onClose={onClose}>
      {!info ? (
        <p className="text-sm text-white/55">No written guide for this exercise yet. Ask the Coach for a walkthrough.</p>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2 text-xs">
            {group && <span className="chip">{group}</span>}
            <span className="chip">{info.muscles}</span>
            <span className="chip">{info.equipment}</span>
          </div>
          <ol className="space-y-3">
            {info.steps.map((s, n) => (
              <li key={n} className="flex gap-3 text-sm text-white/80">
                <span className="gloss-tile flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-serif text-sm">{n + 1}</span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
          <Alternatives name={name} />
          <p className="rounded-xl bg-white/[0.04] p-3 text-xs text-white/60">
            <span className="font-medium text-white/80">Tip: </span>
            {info.tip}
          </p>
          <p className="text-[11px] text-white/35">General guidance. Stop if something hurts, and check with a professional if you have an injury or condition.</p>
        </div>
      )}
    </Modal>
  );
}

function Alternatives({ name }: { name: string }) {
  const a = alternativesFor(name);
  if (!a.easier && !a.harder && a.similar.length === 0) return null;
  return (
    <div>
      <p className="eyebrow mb-2">Alternatives</p>
      <ul className="space-y-1.5 text-sm text-white/70">
        {a.easier && <li>Easier: {a.easier}</li>}
        {a.harder && <li>Harder: {a.harder}</li>}
        {a.similar.length > 0 && <li>Similar: {a.similar.join(", ")}</li>}
      </ul>
    </div>
  );
}

export default function ExerciseLibrary({ onBack }: { onBack: () => void }) {
  const [q, setQ] = useState("");
  const [group, setGroup] = useState("All");
  const [open, setOpen] = useState<string | null>(null);
  const list = EXERCISE_LIBRARY.filter((e) => (group === "All" || e.group === group) && e.name.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <div className="animate-fade-up pt-safe space-y-5 px-5">
      <button onClick={onBack} className="flex items-center gap-1 text-sm text-white/60">
        <Icon name="chevL" size={18} /> Back
      </button>
      <h1 className="display text-[40px]">Exercises</h1>
      <input id="ex-search" className="input" placeholder="Search exercises" aria-label="Search exercises" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
        {GROUPS.map((g) => (
          <button key={g} onClick={() => setGroup(g)} className={`chip shrink-0 ${group === g ? "bg-luna text-black" : "bg-ink-2 text-white/70"}`}>
            {g}
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <p className="text-sm text-white/45">No exercises match.</p>
      ) : (
        <ul className="space-y-2">
          {list.map((e) => (
            <li key={e.name}>
              <button onClick={() => setOpen(e.name)} className="card flex w-full items-center gap-3 p-3 text-left">
                <span className="flex-1">
                  <span className="block text-sm font-medium">{e.name}</span>
                  <span className="block text-xs text-white/45">{EXERCISE_INFO[e.name]?.muscles ?? e.group}</span>
                </span>
                <Icon name="chevR" size={16} className="text-white/30" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && <ExerciseModal name={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

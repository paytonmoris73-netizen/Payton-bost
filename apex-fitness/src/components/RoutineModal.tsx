import { useState } from "react";
import { FOCUSES, generateWorkout, type Equipment, type Focus } from "../lunarAi";
import { useApp, useNav } from "../store";
import type { Level, Workout } from "../types";
import Modal from "./Modal";

const Pills = <T extends string | number>({ label, value, options, onChange, fmt }: { label: string; value: T; options: readonly T[]; onChange: (v: T) => void; fmt?: (v: T) => string }) => (
  <div>
    <p className="mb-2 text-xs text-white/55">{label}</p>
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={String(o)} role="radio" aria-checked={value === o} onClick={() => onChange(o)} className={`chip ${value === o ? "bg-luna text-black" : "bg-ink-2 text-white/70"}`}>
          {fmt ? fmt(o) : String(o)}
        </button>
      ))}
    </div>
  </div>
);

/** Lunar AI routine builder. Everything is generated on the device from the exercise library. */
export default function RoutineModal({ onClose }: { onClose: () => void }) {
  const add = useApp((s) => s.addCustomWorkout);
  const startSession = useNav((s) => s.startSession);
  const [minutes, setMinutes] = useState(20);
  const [focus, setFocus] = useState<Focus>("Full body");
  const [level, setLevel] = useState<Level>("Intermediate");
  const [equipment, setEquipment] = useState<Equipment>("gym");
  const [result, setResult] = useState<Workout | null | "none">(null);
  const [saved, setSaved] = useState(false);

  const build = () => {
    setSaved(false);
    setResult(generateWorkout({ minutes, focus, level, equipment }) ?? "none");
  };
  const save = (w: Workout) => {
    if (!saved) add(w);
    setSaved(true);
  };

  return (
    <Modal title="Build a routine" onClose={onClose}>
      <div className="space-y-4">
        <Pills label="Time" value={minutes} options={[10, 20, 30, 45] as const} onChange={setMinutes} fmt={(v) => `${v} min`} />
        <Pills label="Focus" value={focus} options={FOCUSES} onChange={setFocus} />
        <Pills label="Level" value={level} options={["Beginner", "Intermediate", "Advanced"] as const} onChange={setLevel} />
        <Pills label="Equipment" value={equipment} options={["none", "dumbbells", "gym"] as const} onChange={setEquipment} fmt={(v) => (v === "none" ? "None" : v === "dumbbells" ? "Dumbbells" : "Full gym")} />
        <button onClick={build} className="btn-primary w-full">
          {result ? "Build another" : "Build routine"}
        </button>

        {result === "none" && <p className="text-sm text-white/55">Nothing in the library fits that combination. Try more equipment or a different focus.</p>}
        {result && result !== "none" && (
          <div className="card p-4">
            <p className="display text-[26px]">{result.name}</p>
            <p className="mt-1 text-xs text-white/45">
              About {result.minutes} min · {result.level} · {result.exercises.length} exercises
            </p>
            <ul className="mt-3 space-y-1 text-sm text-white/75">
              {result.exercises.map((e) => (
                <li key={e.name} className="flex justify-between gap-3">
                  <span>{e.name}</span>
                  <span className="text-white/45">{e.sets} × {e.reps ?? `${e.seconds}s`}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex gap-3">
              <button
                onClick={() => {
                  save(result);
                  onClose();
                  startSession(result.id);
                }}
                className="btn-primary flex-1"
              >
                Start now
              </button>
              <button onClick={() => save(result)} disabled={saved} className="btn-ghost flex-1 disabled:opacity-60">
                {saved ? "Saved" : "Save"}
              </button>
            </div>
          </div>
        )}
        <p className="text-[11px] text-white/35">Generated from Lunor's exercise library. General guidance, not medical advice.</p>
      </div>
    </Modal>
  );
}

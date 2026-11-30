import { useState } from "react";
import { dayKey, fmtDay, useToday } from "../lib";
import { useApp } from "../store";

const MOODS = ["Rough", "Low", "Okay", "Good", "Great"];

function Scale({ label, value, onChange, words }: { label: string; value: number; onChange: (n: number) => void; words: string[] }) {
  return (
    <div>
      <p className="mb-2 text-xs text-white/55">
        {label}: <span className="text-white/85">{words[value - 1]}</span>
      </p>
      <div className="flex gap-1.5" role="radiogroup" aria-label={label}>
        {words.map((w, n) => (
          <button
            key={w}
            role="radio"
            aria-checked={value === n + 1}
            onClick={() => onChange(n + 1)}
            className={`chip flex-1 !px-0 ${value === n + 1 ? "bg-luna text-black" : "bg-ink-2 text-white/60"}`}
          >
            {n + 1}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Journal() {
  const today = useToday();
  const journal = useApp((s) => s.journal);
  const save = useApp((s) => s.saveJournal);
  const del = useApp((s) => s.deleteJournal);
  const existing = journal.find((j) => j.date === today);
  const [mood, setMood] = useState(existing?.mood ?? 3);
  const [energy, setEnergy] = useState(existing?.energy ?? 3);
  const [rested, setRested] = useState(existing?.rested ?? 3);
  const [sleep, setSleep] = useState(existing?.sleepHours != null ? String(existing.sleepHours) : "");
  const [note, setNote] = useState(existing?.note ?? "");
  const [msg, setMsg] = useState("");

  const submit = () => {
    const h = sleep.trim() === "" ? undefined : Number(sleep);
    if (h !== undefined && (!Number.isFinite(h) || h < 0 || h > 24)) return setMsg("Sleep must be between 0 and 24 hours.");
    save({ date: dayKey(), mood, energy, rested, note: note.trim().slice(0, 500), ...(h !== undefined ? { sleepHours: h } : {}) });
    setMsg(existing ? "Updated." : "Saved.");
  };

  return (
    <div className="space-y-6">
      <section className="card space-y-4 p-5">
        <div>
          <p className="eyebrow">Check-in · today</p>
          <p className="mt-2 text-xs text-white/45">Optional. Notes stay on this device.</p>
        </div>
        <Scale label="Mood" value={mood} onChange={setMood} words={MOODS} />
        <Scale label="Energy" value={energy} onChange={setEnergy} words={["Drained", "Low", "Steady", "Strong", "Buzzing"]} />
        <Scale label="Rested" value={rested} onChange={setRested} words={["Not at all", "A little", "Fairly", "Well", "Fully"]} />
        <label className="block">
          <span className="mb-1.5 block text-xs text-white/55">Hours slept</span>
          <input id="j-sleep" className="input" inputMode="decimal" placeholder="e.g. 7.5" value={sleep} onChange={(e) => setSleep(e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs text-white/55">Notes</span>
          <textarea id="j-note" className="input min-h-[88px]" maxLength={500} placeholder="How did training feel?" value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <button onClick={submit} className="btn-primary w-full">
          {existing ? "Update check-in" : "Save check-in"}
        </button>
        {msg && (
          <p role="status" className="text-center text-xs text-white/55">
            {msg}
          </p>
        )}
      </section>

      <section>
        <h2 className="eyebrow mb-3">History</h2>
        {journal.length === 0 ? (
          <div className="card p-5 text-sm text-white/45">Your check-ins will appear here.</div>
        ) : (
          <ul className="space-y-2.5">
            {[...journal].reverse().map((j) => (
              <li key={j.id} className="card p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{fmtDay(j.date)}</p>
                  <button onClick={() => del(j.id)} className="text-[11px] text-white/35 underline">
                    Delete
                  </button>
                </div>
                <p className="mt-1 text-xs text-white/50">
                  Mood {MOODS[j.mood - 1]} · Energy {j.energy}/5 · Rested {j.rested}/5{j.sleepHours != null ? ` · ${j.sleepHours} h sleep` : ""}
                </p>
                {j.note && <p className="mt-2 whitespace-pre-wrap text-sm text-white/75">{j.note}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

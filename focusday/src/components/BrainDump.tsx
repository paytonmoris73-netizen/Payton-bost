import { useState } from "react";
import type { Energy, PlanRequest } from "../../shared/types";

const EXAMPLE =
  "call the dentist\nreply to Sam about the trip\nlaundry is piling up\nfinish the slides for Thursday\nbuy birthday gift\nrenew passport";

const ENERGY: { id: Energy; label: string; hint: string }[] = [
  { id: "low", label: "🌱 Low", hint: "Keep it gentle" },
  { id: "ok", label: "🙂 Okay", hint: "Normal day" },
  { id: "high", label: "⚡ High", hint: "Let's go" },
];

interface Props {
  busy: boolean;
  error: string | null;
  onSubmit: (req: PlanRequest) => void;
}

export default function BrainDump({ busy, error, onSubmit }: Props) {
  const [dump, setDump] = useState("");
  const [hours, setHours] = useState(4);
  const [energy, setEnergy] = useState<Energy>("ok");

  return (
    <form
      className="card"
      onSubmit={(e) => {
        e.preventDefault();
        if (dump.trim() && !busy) onSubmit({ dump, hours, energy });
      }}
    >
      <h2>What's on your mind?</h2>
      <p className="muted">Dump everything — messy is fine. No order, no filtering.</p>
      <button type="button" className="chip" onClick={() => setDump(EXAMPLE)}>
        ✨ Try an example
      </button>
      <textarea
        value={dump}
        onChange={(e) => setDump(e.target.value)}
        placeholder={"call the dentist\nreply to Sam about the trip\nlaundry is piling up\nfinish the slides for Thursday\nbuy birthday gift"}
        rows={8}
        autoFocus
      />

      <div className="row">
        <label className="field">
          <span>Hours available today</span>
          <select value={hours} onChange={(e) => setHours(Number(e.target.value))}>
            {[1, 2, 3, 4, 5, 6, 8, 10].map((h) => (
              <option key={h} value={h}>
                {h} {h === 1 ? "hour" : "hours"}
              </option>
            ))}
          </select>
        </label>
        <div className="field">
          <span>Energy right now</span>
          <div className="seg" role="radiogroup" aria-label="Energy">
            {ENERGY.map((o) => (
              <button
                type="button"
                key={o.id}
                role="radio"
                aria-checked={energy === o.id}
                className={energy === o.id ? "on" : ""}
                title={o.hint}
                onClick={() => setEnergy(o.id)}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && <p className="error">{error}</p>}
      <button className="primary big" disabled={!dump.trim() || busy}>
        {busy ? "Planning your day…" : "Make my day"}
      </button>
    </form>
  );
}

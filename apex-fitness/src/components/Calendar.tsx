import { useState } from "react";
import { dayKey } from "../lib";
import type { WorkoutLog } from "../types";
import Icon from "./Icon";

/** Month grid; days with a session are filled. Tap a day to list its sessions. */
export default function Calendar({ logs }: { logs: WorkoutLog[] }) {
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [picked, setPicked] = useState<string | null>(null);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const lead = (new Date(year, month, 1).getDay() + 6) % 7; // Monday first
  const count = new Date(year, month + 1, 0).getDate();
  const byDay = new Map<string, WorkoutLog[]>();
  logs.forEach((l) => byDay.set(l.date, [...(byDay.get(l.date) ?? []), l]));
  const today = dayKey();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
  const key = (d: number) => dayKey(new Date(year, month, d));
  const shift = (n: number) => {
    setCursor(new Date(year, month + n, 1));
    setPicked(null);
  };
  const sel = picked ? byDay.get(picked) ?? [] : [];

  return (
    <div className="card p-4">
      <div className="mb-3 flex items-center justify-between">
        <button onClick={() => shift(-1)} aria-label="Previous month" className="btn-ghost !p-2">
          <Icon name="chevL" size={14} />
        </button>
        <p className="text-sm font-medium">{cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</p>
        <button onClick={() => shift(1)} aria-label="Next month" className="btn-ghost !p-2">
          <Icon name="chevR" size={14} />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <span key={i} className="text-[10px] text-white/35">
            {d}
          </span>
        ))}
        {cells.map((d, i) =>
          d === null ? (
            <span key={`b${i}`} />
          ) : (
            <button
              key={d}
              onClick={() => setPicked(key(d) === picked ? null : key(d))}
              aria-label={`${key(d)}${byDay.has(key(d)) ? `, ${byDay.get(key(d))!.length} session` : ""}`}
              className={`aspect-square rounded-full text-xs tabular-nums transition ${
                byDay.has(key(d)) ? "bg-luna font-semibold text-black" : "text-white/55 hover:bg-white/5"
              } ${key(d) === today ? "ring-1 ring-luna-light ring-offset-2 ring-offset-[#121117]" : ""} ${key(d) === picked ? "outline outline-1 outline-white/60" : ""}`}
            >
              {d}
            </button>
          ),
        )}
      </div>
      {picked && (
        <div className="mt-3 border-t border-white/[0.07] pt-3 text-sm">
          {sel.length === 0 ? (
            <p className="text-white/45">No sessions on this day.</p>
          ) : (
            <ul className="space-y-1.5">
              {sel.map((l) => (
                <li key={l.id} className="flex justify-between">
                  <span>{l.name}</span>
                  <span className="text-white/50">{l.minutes} min · {l.calories} kcal</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

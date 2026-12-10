import { useState } from "react";
import { pct } from "../lib";
import { masteryColorClass } from "../selectors";
import type { TopicMastery } from "../types";

/** A tap-to-expand knowledge map: real topics grouped by subject, color-coded by actual measured mastery — not a decorative graph. */
export function KnowledgeMap({ masteries, subjectLabel }: { masteries: TopicMastery[]; subjectLabel: (id: string) => string }) {
  const [active, setActive] = useState<string | null>(null);
  if (masteries.length === 0) return null;

  const bySubject = new Map<string, TopicMastery[]>();
  for (const m of masteries) {
    const arr = bySubject.get(m.subjectId) ?? [];
    arr.push(m);
    bySubject.set(m.subjectId, arr);
  }

  return (
    <div className="flex flex-col gap-4">
      {[...bySubject.entries()].map(([sid, topics]) => (
        <div key={sid}>
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-faint">{subjectLabel(sid)}</p>
          <div className="flex flex-wrap gap-2">
            {topics.map((m) => {
              const key = `${sid}::${m.topic}`;
              return (
                <button
                  key={key}
                  onClick={() => setActive(active === key ? null : key)}
                  className={`max-w-full rounded-xl border px-3 py-2 text-left text-xs font-semibold ${masteryColorClass(m)}`}
                >
                  <span className="block truncate">{m.topic}</span>
                  {active === key && (
                    <span className="mt-1 block font-normal text-[11px] text-ink-soft">
                      {m.total >= 3 ? `${pct(m.correct, m.total)}% accuracy over ${m.total} question${m.total === 1 ? "" : "s"}` : "Not enough attempts yet"}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

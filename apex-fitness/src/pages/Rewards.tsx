import Icon from "../components/Icon";
import { ACHIEVEMENTS, isUnlocked, levelInfo, totalXp, type AchCtx } from "../gamify";
import { THEMES } from "../themes";
import { useApp } from "../store";

export function useAchCtx(): AchCtx {
  const { logs, meals, journal, water, customWorkouts, measurements, bonusXp } = useApp();
  return {
    logs,
    meals,
    journal,
    water,
    customCount: customWorkouts.length,
    measurementCount: measurements.length,
    level: levelInfo(totalXp(logs, bonusXp)).level,
  };
}

export default function Rewards() {
  const { logs, bonusXp, theme, setPref } = useApp();
  const ctx = useAchCtx();
  const xp = totalXp(logs, bonusXp);
  const lv = levelInfo(xp);
  const unlocked = ACHIEVEMENTS.filter((a) => isUnlocked(a, ctx));

  return (
    <div className="space-y-6">
      <section className="card p-6">
        <p className="eyebrow">Level {lv.level}</p>
        <h2 className="display mt-2 text-[34px]">{lv.title}</h2>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={lv.pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progress to next level">
          <div className="glow-fill h-full rounded-full transition-all" style={{ width: `${lv.pct}%` }} />
        </div>
        <p className="mt-2 text-xs text-white/45">
          {xp.toLocaleString()} XP · {(lv.need - lv.into).toLocaleString()} to level {lv.level + 1}
        </p>
        <p className="mt-3 text-xs text-white/40">100 XP per session plus 5 per active minute. Challenges add more. Only your own progress counts here.</p>
      </section>

      <section>
        <h2 className="eyebrow mb-3">Badges · {unlocked.length} of {ACHIEVEMENTS.length}</h2>
        <ul className="grid grid-cols-2 gap-3">
          {ACHIEVEMENTS.map((a) => {
            const [v, max] = a.progress(ctx);
            const done = v >= max;
            return (
              <li key={a.id} className={`card p-4 ${done ? "" : "opacity-80"}`}>
                <span className={`flex h-9 w-9 items-center justify-center rounded-full ${done ? "bg-luna text-black" : "gloss-tile"}`}>
                  <Icon name={done ? a.icon : "lock"} size={16} />
                </span>
                <p className="mt-3 text-sm font-medium">{a.name}</p>
                <p className="mt-0.5 text-xs text-white/45">{a.desc}</p>
                {!done && (
                  <p className="mt-2 text-[11px] tabular-nums text-white/40">
                    {Math.min(v, max).toLocaleString()} / {max.toLocaleString()}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h2 className="eyebrow mb-3">Themes</h2>
        <ul className="grid grid-cols-2 gap-3">
          {THEMES.map((t) => {
            const locked = lv.level < t.level;
            const active = theme === t.id;
            return (
              <li key={t.id}>
                <button
                  disabled={locked}
                  onClick={() => setPref({ theme: t.id })}
                  aria-pressed={active}
                  className={`card flex w-full items-center gap-3 p-3 text-left ${active ? "!border-luna" : ""} ${locked ? "opacity-50" : ""}`}
                >
                  <span className="h-8 w-8 shrink-0 rounded-full" style={{ background: `rgb(${t.luna})` }} />
                  <span className="text-sm">
                    <span className="block font-medium">{t.name}</span>
                    <span className="block text-[11px] text-white/45">{locked ? `Unlocks at level ${t.level}` : active ? "In use" : "Tap to use"}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

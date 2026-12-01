import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useShallow } from "zustand/react/shallow";
import Icon from "../components/Icon";
import LineChart from "../components/LineChart";
import Modal from "../components/Modal";
import { exportBackup, parseBackup } from "../backup";
import { PREMIUM_FEATURES, RIVALS } from "../data";
import { daysAgo, dayKey, fmtDay, fmtNum, pointsFor, topPrs, useToday } from "../lib";
import { PLANS, fmtMoney, hasPremium, planById, type PlanId } from "../payments";
import Calendar from "../components/Calendar";
import { levelInfo, totalXp, weeklyRecap } from "../gamify";
import { THEMES } from "../themes";
import Checkout from "./Checkout";
import Journal from "./Journal";
import Rewards from "./Rewards";
import Perks from "./Perks";
import { useApp, useNav } from "../store";
import type { ProfileSection, WidgetId } from "../types";
import { getDisplay, setQualityPref, subscribeDisplay, type QualityPref } from "../perf";
import { confirmAsk, notify, useUi } from "../ui";

const SECTIONS: { id: ProfileSection; label: string }[] = [
  { id: "progress", label: "Progress" },
  { id: "rewards", label: "Rewards" },
  { id: "journal", label: "Journal" },
  { id: "leaderboard", label: "Leaderboard" },
  { id: "premium", label: "Premium" },
  { id: "settings", label: "Settings" },
];

export default function Profile() {
  const section = useNav((s) => s.section);
  const go = useNav((s) => s.go);
  const name = useApp((s) => s.name);
  const premium = hasPremium(useApp((s) => s.subscription), useToday());

  return (
    <div className="animate-fade-up pt-safe space-y-6 px-6">
      <header className="flex items-center gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/15 font-serif text-2xl text-luna-light">
          {name.charAt(0).toUpperCase()}
        </div>
        <div className="flex-1">
          <h1 className="display text-[34px]">{name}</h1>
          <p className={`eyebrow mt-1 ${premium ? "!text-moon" : ""}`}>{premium ? "Premium member" : "Standard"}</p>
        </div>
      </header>

      <div className="no-scrollbar -mx-6 flex gap-1.5 overflow-x-auto px-6">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            onClick={() => go("profile", s.id)}
            className={`chip shrink-0 ${section === s.id ? "bg-luna text-black" : "bg-ink-2 text-white/60"}`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {section === "progress" && <Progress />}
      {section === "rewards" && <Rewards />}
      {section === "journal" && <Journal />}
      {section === "leaderboard" && <Leaderboard />}
      {section === "premium" && <Premium />}
      {section === "settings" && <Settings />}
    </div>
  );
}

/* ---------------- Progress ---------------- */

const RANGES = [
  { id: "1W", days: 7 },
  { id: "1M", days: 30 },
  { id: "3M", days: 90 },
  { id: "1Y", days: 365 },
  { id: "All", days: 100000 },
] as const;

function Progress() {
  const { measurements, logs, addMeasurement, deleteLog, journal } = useApp(
    useShallow((s) => ({ measurements: s.measurements, logs: s.logs, addMeasurement: s.addMeasurement, deleteLog: s.deleteLog, journal: s.journal })),
  );
  const range = useUi((s) => s.progressRange) as (typeof RANGES)[number]["id"];
  const setRange = (r: string) => useUi.getState().set({ progressRange: r });
  const [open, setOpen] = useState(false);

  const days = RANGES.find((r) => r.id === range)!.days;
  const inRange = useMemo(() => {
    const cutoff = daysAgo(days);
    const r = measurements.filter((m) => m.date >= cutoff);
    return r.length >= 2 ? r : measurements.slice(-2); // always show a delta if we can
  }, [measurements, days]);

  const first = inRange[0];
  const last = measurements.length ? measurements[measurements.length - 1] : undefined;
  const hasDelta = !!first && !!last && first.date !== last.date;
  const delta = (k: "weight" | "bodyFat" | "muscle") => (hasDelta ? +(last![k] - first![k]).toFixed(1) : 0);
  const sign = (n: number) => (n > 0 ? `+${n}` : `${n}`);

  // Minutes active per day, last 7 days (one pass over the history, not seven).
  const week = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => daysAgo(6 - i));
    const totals = new Map(days.map((d) => [d, 0]));
    for (const l of logs) if (totals.has(l.date)) totals.set(l.date, totals.get(l.date)! + l.minutes);
    return days.map((d) => ({ d, label: new Date(d + "T00:00").toLocaleDateString("en-US", { weekday: "narrow" }), min: totals.get(d)! }));
  }, [logs]);
  const maxMin = Math.max(30, ...week.map((w) => w.min));
  const prs = useMemo(() => topPrs(logs, 5), [logs]);
  const history = useMemo(() => [...logs].reverse().slice(0, 10), [logs]);

  return (
    <>
      <div className="flex gap-2">
        {RANGES.map((r) => (
          <button key={r.id} onClick={() => setRange(r.id)} className={`chip flex-1 ${range === r.id ? "bg-luna text-black" : "bg-ink-2 text-white/60"}`}>
            {r.id}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Delta value={hasDelta ? `${sign(delta("muscle"))} lbs` : "—"} label="Muscle" good={delta("muscle") >= 0} />
        <Delta value={hasDelta ? `${sign(delta("bodyFat"))}%` : "—"} label="Body Fat" good={delta("bodyFat") <= 0} />
        <Delta value={hasDelta ? `${sign(delta("weight"))} lbs` : "—"} label="Weight" good />
      </div>

      <div className="card p-4">
        <p className="mb-2 text-xs font-semibold text-white/50">Weight trend</p>
        {measurements.length === 0 ? (
          <div className="flex h-[120px] flex-col items-center justify-center gap-2 text-center text-xs text-white/50">
            Log your weight to start your trend.
            <button onClick={() => setOpen(true)} className="btn-primary px-4 py-2 text-xs">
              <Icon name="plus" size={12} /> Log measurements
            </button>
          </div>
        ) : (
          <LineChart values={inRange.map((m) => m.weight)} />
        )}
      </div>

      <section className="card space-y-2 p-5">
        <p className="eyebrow">Weekly recap</p>
        {weeklyRecap(logs, journal).map((line, n) => (
          <p key={n} className={n === 0 ? "text-sm text-white/85" : "text-sm text-white/55"}>
            {line}
          </p>
        ))}
      </section>

      <Calendar logs={logs} />

      <div className="card p-4">
        <p className="mb-3 text-xs font-semibold text-white/50">Active minutes · last 7 days</p>
        <div className="flex h-24 items-end gap-2">
          {week.map((w) => (
            <div key={w.d} className="flex h-full flex-1 flex-col items-center gap-1">
              <div className="flex w-full flex-1 items-end">
                <div
                  className={`h-full w-full origin-bottom rounded-t-md transition-transform duration-500 [transition-timing-function:var(--ease-out)] ${w.min ? "glow-fill" : "bg-white/10"}`}
                  style={{ transform: `scaleY(${Math.max(0.06, w.min / maxMin)})` }}
                  title={`${w.min} min`}
                />
              </div>
              <span className="text-[10px] text-white/40">{w.label}</span>
            </div>
          ))}
        </div>
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="eyebrow">Body Measurements</h2>
          <button onClick={() => setOpen(true)} className="flex items-center gap-1 text-xs font-medium text-luna-light">
            <Icon name="plus" size={14} /> Log
          </button>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Measure label="Weight" value={last ? `${last.weight} lbs` : "—"} />
          <Measure label="Body Fat" value={last ? `${last.bodyFat}%` : "—"} />
          <Measure label="Muscle Mass" value={last ? `${last.muscle} lbs` : "—"} />
        </div>
      </section>

      <section>
        <h2 className="eyebrow mb-3">Personal Records</h2>
        {prs.length === 0 ? (
          <div className="card p-4 text-sm text-white/50">Enter the weight you lift during a workout and your best lifts show up here.</div>
        ) : (
          <ul className="card divide-y divide-line overflow-hidden">
            {prs.map((p) => (
              <li key={p.exercise} className="flex items-center gap-3 px-4 py-3">
                <Icon name="trophy" size={15} className="text-moon" />
                <span className="flex-1 text-sm">{p.exercise}</span>
                <span className="text-sm font-medium tabular-nums">{p.weight} lbs</span>
                <span className="text-xs text-white/40">× {p.reps}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="eyebrow mb-3">Workout History</h2>
        {history.length === 0 ? (
          <div className="card p-4 text-sm text-white/50">No workouts logged yet.</div>
        ) : (
          <ul className="space-y-2">
            {history.map((l) => (
              <li key={l.id} className="card lazy-row flex items-center gap-3 p-3">
                <div className="flex-1">
                  <p className="text-sm font-medium">{l.name}</p>
                  <p className="text-xs text-white/50">
                    {fmtDay(l.date)} · {l.minutes} min · {fmtNum(l.calories)} kcal
                  </p>
                </div>
                <button
                  onClick={async () => (await confirmAsk({ title: `Delete this ${l.name} entry?`, confirm: "Delete", danger: true })) && deleteLog(l.id)}
                  aria-label={`Delete ${l.name} on ${l.date}`}
                  className="p-2 text-white/30 hover:text-white"
                >
                  <Icon name="trash" size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {open && (
        <LogMeasurement
          initial={last}
          onClose={() => setOpen(false)}
          onSave={(m) => {
            addMeasurement(m);
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

function Delta({ value, label, good }: { value: string; label: string; good: boolean }) {
  return (
    <div className="card py-4 text-center">
      <div className={`display text-[26px] ${good ? "text-lime-luna" : "text-[#e3b5a4]"}`}>{value}</div>
      <div className="text-[11px] text-white/45">{label}</div>
    </div>
  );
}

function Measure({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-3">
      <div className="text-[11px] text-white/50">{label}</div>
      <div className="display mt-1 text-[22px]">{value}</div>
    </div>
  );
}

function LogMeasurement({ initial, onClose, onSave }: { initial?: { weight: number; bodyFat: number; muscle: number }; onClose: () => void; onSave: (m: { date: string; weight: number; bodyFat: number; muscle: number }) => void }) {
  const [w, setW] = useState(initial ? String(initial.weight) : "");
  const [bf, setBf] = useState(initial ? String(initial.bodyFat) : "");
  const [mu, setMu] = useState(initial ? String(initial.muscle) : "");
  const nums = [Number(w), Number(bf), Number(mu)];
  const filled = [w, bf, mu].every((v) => v.trim() !== "");
  const valid = filled && nums.every((n) => Number.isFinite(n) && n > 0) && nums[0] <= 2000 && nums[1] < 100 && nums[2] <= 2000 && nums[2] < nums[0];

  return (
    <Modal title="Log measurements" onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) onSave({ date: dayKey(), weight: nums[0], bodyFat: nums[1], muscle: nums[2] });
        }}
      >
        <Field label="Weight (lbs)" value={w} onChange={setW} />
        <Field label="Body fat (%)" value={bf} onChange={setBf} />
        <Field label="Muscle mass (lbs)" value={mu} onChange={setMu} />
        {filled && !valid && (
          <p className="text-xs text-red-400">Check the numbers: body fat must be under 100%, and muscle mass less than your weight.</p>
        )}
        <button type="submit" disabled={!valid} className="btn-primary w-full disabled:opacity-40">
          Save for today
        </button>
      </form>
    </Modal>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block text-xs font-semibold text-white/60">
      {label}
      <input className="input mt-1" type="number" step="0.1" min={0} inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

/* ---------------- Leaderboard ---------------- */

const BOARDS = ["Friends", "Global", "Weekly"] as const;

function Leaderboard() {
  const logs = useApp((s) => s.logs);
  const name = useApp((s) => s.name);
  const [board, setBoard] = useState<(typeof BOARDS)[number]>("Weekly");

  const days = board === "Weekly" ? 7 : 30;
  const mine = pointsFor(logs, days);
  const rivals = (board === "Friends" ? RIVALS.slice(0, 5) : RIVALS).map((r) => ({ name: r.name, pts: Math.round(r.weekly * (days / 7) * (board === "Global" ? 2.2 : 1)), me: false }));
  const rows = [...rivals, { name: "You", pts: mine, me: true }].sort((a, b) => b.pts - a.pts);
  const myRank = rows.findIndex((r) => r.me) + 1;
  const podium = rows.slice(0, 3);

  return (
    <>
      <div className="flex gap-2">
        {BOARDS.map((b) => (
          <button key={b} onClick={() => setBoard(b)} className={`chip flex-1 ${board === b ? "bg-luna text-black" : "bg-ink-2 text-white/60"}`}>
            {b}
          </button>
        ))}
      </div>

      <div className="card grid grid-cols-3 divide-x divide-white/[0.07] py-5 text-center">
        {podium.map((p, i) => (
          <div key={`${i}-${p.name}`} className="px-2">
            <div className={`eyebrow ${i === 0 ? "!text-moon" : ""}`}>{["First", "Second", "Third"][i]}</div>
            <div className={`display mt-2 truncate text-[22px] ${p.me ? "italic text-luna-light" : ""}`}>{p.me ? "You" : p.name}</div>
            <div className="mt-1 text-xs tabular-nums text-white/45">{fmtNum(p.pts)} pts</div>
          </div>
        ))}
      </div>

      <ul className="card divide-y divide-line overflow-hidden">
        {rows.map((r, i) => (
          <li key={`${i}-${r.name}`} className={`flex items-center gap-4 px-5 py-3.5 ${r.me ? "bg-white/[0.03]" : ""}`}>
            <span className="w-5 font-serif text-lg text-white/40">{i + 1}</span>
            <span className={`min-w-0 flex-1 truncate text-sm ${r.me ? "font-medium text-luna-light" : ""}`}>{r.me ? `${name} (you)` : r.name}</span>
            <span className="text-sm tabular-nums text-white/55">{fmtNum(r.pts)}</span>
          </li>
        ))}
      </ul>

      <p className="px-1 text-sm leading-relaxed text-white/60">
        {mine === 0 ? (
          <>Complete a session to join the standings. Each session earns 100 points, plus 5 per active minute.</>
        ) : (
          <>
            You are currently ranked <span className="font-medium text-[#f2eee8]">#{myRank}</span>.
          </>
        )}
      </p>
      <p className="text-center text-[11px] text-white/30">Other athletes are sample data — there's no server behind this demo.</p>
    </>
  );
}

/* ---------------- Premium ---------------- */

function Premium() {
  const sub = useApp((s) => s.subscription);
  const payments = useApp((s) => s.payments);
  const cancel = useApp((s) => s.cancelSubscription);
  const resume = useApp((s) => s.resumeSubscription);
  const today = useToday();
  const [planId, setPlanId] = useState<PlanId>("yearly");
  const [checkout, setCheckout] = useState(false);
  const active = hasPremium(sub, today);
  const longDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  return (
    <>
      {active && <Perks />}
      <div className="card relative overflow-hidden p-6">
        <p className="eyebrow !text-moon">Membership</p>
        <h2 className="display mt-2 text-[36px]">
          Lunor <span className="italic text-moon">Premium</span>
        </h2>

        {active && sub ? (
          <>
            <p className="mt-1 text-sm text-white/60">
              {planById(sub.plan).name} plan · {fmtMoney(planById(sub.plan).price)} / {planById(sub.plan).period}
            </p>
            <div className="mt-5 space-y-2 rounded-2xl border border-white/10 bg-black/25 p-4 text-sm">
              <Row2 label="Status" value={sub.status === "active" ? "Active" : "Canceled"} accent={sub.status === "active"} />
              <Row2 label={sub.status === "active" ? "Next payment" : "Access until"} value={longDate(sub.renewsOn)} />
              <Row2 label="Payment method" value={`${sub.brand} •••• ${sub.last4}`} />
              <Row2 label="Member since" value={longDate(sub.startedOn)} />
            </div>
            {sub.status === "active" ? (
              <button
                onClick={async () =>
                  (await confirmAsk({ title: "Cancel Premium?", message: `You'll keep it until ${longDate(sub.renewsOn)} and won't be charged again.`, confirm: "Cancel subscription", cancel: "Keep Premium", danger: true })) && cancel()
                }
                className="btn-ghost mt-5 w-full"
              >
                Cancel subscription
              </button>
            ) : (
              <button onClick={resume} className="btn-primary mt-5 w-full py-3.5">
                Resume subscription
              </button>
            )}
          </>
        ) : (
          <>
            <p className="mt-2 text-sm leading-relaxed text-white/55">Deeper programming, detailed nutrition and priority support.</p>
            <ul className="my-5 space-y-3">
              {PREMIUM_FEATURES.map((f) => (
                <li key={f} className="flex items-center gap-3 text-sm">
                  <Icon name="check" size={14} className="text-moon" />
                  {f}
                </li>
              ))}
            </ul>
            <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Choose a plan">
              {PLANS.map((p) => {
                const on = planId === p.id;
                return (
                  <button
                    key={p.id}
                    role="radio"
                    aria-checked={on}
                    onClick={() => setPlanId(p.id)}
                    className={`relative rounded-2xl border p-3 text-left transition ${
                      on ? "border-moon/70 bg-white/[0.03]" : "border-white/10"
                    }`}
                  >
                    {p.note && (
                      <span className="absolute -top-2 right-2 rounded-full bg-moon px-2 py-0.5 text-[10px] font-medium text-black">{p.note}</span>
                    )}
                    <span className="eyebrow block">{p.name}</span>
                    <span className="display mt-1 block text-[30px]">{fmtMoney(p.price)}</span>
                    <span className="block text-[11px] text-white/50">
                      per {p.period}
                      {p.period === "year" ? ` · ${fmtMoney(p.price / 12)}/mo` : ""}
                    </span>
                  </button>
                );
              })}
            </div>
            <button onClick={() => setCheckout(true)} className="btn-primary mt-5 w-full py-3.5 text-base">
              Continue · {fmtMoney(planById(planId).price)}
            </button>
            <p className="mt-3 text-center text-[11px] text-white/35">Test mode — payments are simulated and no real money is charged.</p>
          </>
        )}
      </div>

      {payments.length > 0 && (
        <section>
          <h2 className="eyebrow mb-3">Billing history</h2>
          <ul className="card divide-y divide-line overflow-hidden">
            {payments.slice(0, 24).map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-4 py-3">
                <Icon name="card" size={18} className="text-white/50" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">Premium · {planById(p.plan).name}</span>
                  <span className="block text-xs text-white/50">
                    {longDate(p.date)} · {p.brand} •••• {p.last4}
                  </span>
                </span>
                <span className="text-sm tabular-nums">{fmtMoney(p.amount)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-center text-[11px] text-white/30">Test-mode receipts.</p>
        </section>
      )}

      {checkout && <Checkout planId={planId} onClose={() => setCheckout(false)} />}
    </>
  );
}

function Row2({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-white/50">{label}</span>
      <span className={`text-right font-semibold ${accent ? "text-lime-luna" : ""}`}>{value}</span>
    </div>
  );
}

/* ---------------- Settings ---------------- */

const FIELDS = [
  { key: "calorieGoal", label: "Daily calories (kcal)", min: 1200, max: 6000 },
  { key: "proteinGoal", label: "Protein (g)", min: 20, max: 400 },
  { key: "carbGoal", label: "Carbs (g)", min: 20, max: 800 },
  { key: "fatGoal", label: "Fat (g)", min: 10, max: 300 },
  { key: "dailyActiveGoal", label: "Active minutes per day", min: 5, max: 300 },
] as const;

function Settings() {
  const app = useApp.getState();
  const [name, setName] = useState(app.name);
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(FIELDS.map((f) => [f.key, String(app[f.key])])));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const save = () => {
    const out: Record<string, number> = {};
    for (const f of FIELDS) {
      const n = Number(vals[f.key]);
      if (!Number.isFinite(n) || n < f.min || n > f.max) return setMsg({ ok: false, text: `${f.label} must be between ${f.min} and ${f.max}.` });
      out[f.key] = Math.round(n);
    }
    app.setGoals(out);
    app.setName(name);
    setMsg({ ok: true, text: "Saved." });
  };

  const download = () => {
    const blob = new Blob([exportBackup(useApp.getState())], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lunor-backup-${dayKey()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setMsg({ ok: true, text: "Backup downloaded." });
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const data = parseBackup(await file.text());
      if (!(await confirmAsk({ title: "Replace everything on this device?", message: `The backup has ${data.logs.length} workouts and ${data.meals.length} meals. This overwrites what is here now.`, confirm: "Replace", danger: true }))) {
        if (fileRef.current) fileRef.current.value = "";
        return;
      }
      app.restore(data);
      setName(data.name);
      setVals(Object.fromEntries(FIELDS.map((f) => [f.key, String(data[f.key])])));
      setMsg({ ok: true, text: "Backup restored." });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Couldn't read that file." });
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div className="space-y-5">
      <section className="card space-y-3 p-4">
        <h2 className="eyebrow">Profile &amp; goals</h2>
        <label className="block text-xs font-semibold text-white/60">
          Name
          <input className="input mt-1" value={name} maxLength={24} onChange={(e) => { setName(e.target.value); setMsg(null); }} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          {FIELDS.map((f) => (
            <label key={f.key} className="block text-xs font-semibold text-white/60">
              {f.label}
              <input
                className="input mt-1"
                type="number"
                inputMode="numeric"
                value={vals[f.key]}
                min={f.min}
                max={f.max}
                onChange={(e) => {
                  const v = e.target.value;
                  setVals((p) => ({ ...p, [f.key]: v }));
                  setMsg(null);
                }}
              />
            </label>
          ))}
        </div>
        <button onClick={save} className="btn-primary w-full">
          Save changes
        </button>
      </section>

      <Appearance />
      <DisplaySettings />

      <section className="card space-y-3 p-4">
        <h2 className="eyebrow">Your data</h2>
        <p className="text-xs text-white/50">
          Everything is stored only in this browser. Download a backup so you don't lose it if you clear your browser data or switch phones.
        </p>
        <div className="flex gap-2">
          <button onClick={download} className="btn-ghost flex-1">
            Export backup
          </button>
          <button onClick={() => fileRef.current?.click()} className="btn-ghost flex-1">
            Import backup
          </button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} />
        <button
          onClick={async () => (await confirmAsk({ title: "Erase all data?", message: "Your workouts, meals and measurements on this device will be deleted.", confirm: "Erase", danger: true })) && app.reset()}
          className="mx-auto block pt-1 text-xs text-white/30 underline"
        >
          Reset all data
        </button>
      </section>

      {msg && (
        <p role="status" className={`text-center text-sm font-semibold ${msg.ok ? "text-lime-luna" : "text-red-400"}`}>
          {msg.text}
        </p>
      )}
    </div>
  );
}

/* ---------------- Display (quality + motion) ---------------- */

const QUALITY: { id: QualityPref; label: string }[] = [
  { id: "auto", label: "Auto" },
  { id: "high", label: "High" },
  { id: "balanced", label: "Balanced" },
  { id: "performance", label: "Light" },
];

function DisplaySettings() {
  const d = useSyncExternalStore(subscribeDisplay, getDisplay, getDisplay);
  const tierName = d.tier === "performance" ? "Light" : d.tier[0].toUpperCase() + d.tier.slice(1);
  return (
    <section className="card space-y-3 p-4" aria-labelledby="disp">
      <h2 id="disp" className="eyebrow">Display</h2>
      <div>
        <p className="mb-2 text-xs font-semibold text-white/60">Visual quality</p>
        <div className="flex gap-1.5" role="radiogroup" aria-label="Visual quality">
          {QUALITY.map((q) => (
            <button
              key={q.id}
              role="radio"
              aria-checked={d.quality === q.id}
              onClick={() => {
                setQualityPref(q.id);
                notify(q.id === "auto" ? "Quality adapts to your device automatically." : `Visual quality set to ${q.label}.`, "success");
              }}
              className={`chip flex-1 !px-1 ${d.quality === q.id ? "bg-luna text-black" : "bg-ink-2 text-white/60"}`}
            >
              {q.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-white/40">
          {d.quality === "auto" ? `Adapting to this device. Currently ${tierName}.` : "Fixed by you."} Lighter settings keep the same look with cheaper effects, for smoother scrolling on slower devices.
        </p>
      </div>
    </section>
  );
}

const WIDGET_LABELS: Record<WidgetId, string> = {
  motivation: "Daily thought",
  rings: "Activity rings",
  challenges: "Challenges",
  week: "This week",
  upcoming: "Coming up",
  recent: "Recent activity",
};

function Toggle({ label, note, on, onChange }: { label: string; note?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex w-full items-center justify-between gap-4 py-2 text-left">
      <span>
        <span className="block text-sm">{label}</span>
        {note && <span className="block text-xs text-white/40">{note}</span>}
      </span>
      <span className={`flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 transition ${on ? "bg-luna" : "bg-white/15"}`}>
        <span className={`h-5 w-5 rounded-full bg-black transition-transform ${on ? "translate-x-4" : ""}`} style={on ? undefined : { background: "#f2eee8" }} />
      </span>
    </button>
  );
}

function Appearance() {
  const { textScale, reduceMotion, haptics, voice, theme, widgetOrder, hiddenWidgets, setPref, toggleWidget, moveWidget, logs, bonusXp } = useApp();
  const level = levelInfo(totalXp(logs, bonusXp)).level;
  return (
    <>
      <section className="card space-y-3 p-4">
        <p className="eyebrow">Appearance</p>
        <div className="flex flex-wrap gap-2">
          {THEMES.map((t) => (
            <button
              key={t.id}
              disabled={level < t.level}
              onClick={() => setPref({ theme: t.id })}
              aria-pressed={theme === t.id}
              className={`chip flex items-center gap-2 ${theme === t.id ? "!border-luna" : ""} ${level < t.level ? "opacity-40" : ""}`}
            >
              <span className="h-3 w-3 rounded-full" style={{ background: `rgb(${t.luna})` }} />
              {t.name}
              {level < t.level && <Icon name="lock" size={11} />}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-white/35">Themes unlock as you level up.</p>
      </section>

      <section className="card space-y-1 p-4">
        <p className="eyebrow mb-2">Accessibility</p>
        <p className="text-xs text-white/55">Text size</p>
        <div className="flex gap-2 pb-2" role="radiogroup" aria-label="Text size">
          {(["normal", "large", "xl"] as const).map((t) => (
            <button key={t} role="radio" aria-checked={textScale === t} onClick={() => setPref({ textScale: t })} className={`chip flex-1 ${textScale === t ? "bg-luna text-black" : "bg-ink-2 text-white/60"}`}>
              {t === "normal" ? "Default" : t === "large" ? "Large" : "Largest"}
            </button>
          ))}
        </div>
        <Toggle label="Reduce motion" note="Turns off animations" on={reduceMotion} onChange={(v) => setPref({ reduceMotion: v })} />
        <Toggle label="Voice coaching" note="Spoken cues during workouts, where supported" on={voice} onChange={(v) => setPref({ voice: v })} />
        <Toggle label="Haptic feedback" note="Vibrate on set changes, where supported" on={haptics} onChange={(v) => setPref({ haptics: v })} />
      </section>

      <section className="card p-4">
        <p className="eyebrow mb-2">Home layout</p>
        <ul className="divide-y divide-white/[0.07]">
          {widgetOrder.map((id, n) => (
            <li key={id} className="flex items-center gap-1 py-1.5">
              <div className="flex-1">
                <Toggle label={WIDGET_LABELS[id]} on={!hiddenWidgets.includes(id)} onChange={() => toggleWidget(id)} />
              </div>
              <button aria-label={`Move ${WIDGET_LABELS[id]} up`} disabled={n === 0} onClick={() => moveWidget(id, -1)} className="btn-ghost !p-2 disabled:opacity-30">
                <Icon name="chevL" size={12} className="rotate-90" />
              </button>
              <button aria-label={`Move ${WIDGET_LABELS[id]} down`} disabled={n === widgetOrder.length - 1} onClick={() => moveWidget(id, 1)} className="btn-ghost !p-2 disabled:opacity-30">
                <Icon name="chevR" size={12} className="rotate-90" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

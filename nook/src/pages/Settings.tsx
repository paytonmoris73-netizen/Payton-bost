import { useRef, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../store";
import { Icon } from "../components/Icon";
import { notify } from "../components/Toast";
import { serializeBackup, parseBackup } from "../backup";
import type { ExplanationStyle, TeachingPersonality, TextScale, ThemeMode } from "../types";

const PERSONALITIES: { id: TeachingPersonality; label: string }[] = [
  { id: "simple", label: "Simple" }, { id: "visual", label: "Visual" }, { id: "step", label: "Step-by-Step" },
  { id: "socratic", label: "Socratic" }, { id: "challenge", label: "Challenge" }, { id: "patient", label: "Patient" },
];
const STYLES: { id: ExplanationStyle; label: string }[] = [
  { id: "simple", label: "Simple" }, { id: "example", label: "Examples" }, { id: "step", label: "Step-by-step" }, { id: "visual", label: "Visual" }, { id: "detailed", label: "Detailed" },
];

export default function Settings() {
  const nav = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const state = useStore();

  function exportData() {
    const json = serializeBackup(state as unknown as Record<string, unknown>);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nook-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Backup downloaded.", "success");
  }

  function importData(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const result = parseBackup(String(reader.result));
      if (!result.ok) {
        notify(result.error ?? "Couldn't import that file.", "error");
        return;
      }
      state.importState(result.data as Record<string, unknown> as Parameters<typeof state.importState>[0]);
      notify("Backup restored.", "success");
    };
    reader.readAsText(file);
  }

  return (
    <div className="flex flex-col gap-6 px-4 pb-10 pt-6">
      <button className="flex w-fit items-center gap-1.5 text-sm font-semibold text-ink-soft" onClick={() => nav(-1)}>
        <Icon name="arrow-left" size={16} /> Back
      </button>
      <h1 className="font-display text-2xl font-bold text-ink">Settings</h1>

      <Section title="AI tutor">
        <p className="mb-2 text-xs text-ink-faint">Default teaching personality</p>
        <div className="flex flex-wrap gap-1.5">
          {PERSONALITIES.map((p) => (
            <button key={p.id} onClick={() => state.setTeachingPersonality(p.id)} className={state.teachingPersonality === p.id ? "chip-active" : "chip"}>{p.label}</button>
          ))}
        </div>
        <p className="mb-2 mt-4 text-xs text-ink-faint">Preferred explanation style</p>
        <div className="flex flex-wrap gap-1.5">
          {STYLES.map((s) => (
            <button key={s.id} onClick={() => state.setExplanationStyle(s.id)} className={state.explanationStyle === s.id ? "chip-active" : "chip"}>{s.label}</button>
          ))}
        </div>
        <Toggle label="Voice (read-aloud + speech input)" checked={state.voiceEnabled} onChange={state.setVoiceEnabled} />
      </Section>

      <Section title="AI memory">
        <Toggle label="Let the tutor remember learning context" checked={state.aiMemoryEnabled} onChange={state.toggleAiMemory} />
        <p className="mt-2 text-xs text-ink-soft">{state.memoryNotes.length === 0 ? "Nothing saved yet." : "What's saved:"}</p>
        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-ink-soft">
          {state.memoryNotes.map((n, i) => <li key={i}>{n}</li>)}
        </ul>
        {state.memoryNotes.length > 0 && (
          <button className="btn-sm btn-ghost mt-2" onClick={() => { state.clearMemory(); notify("Memory cleared.", "success"); }}>Delete memory</button>
        )}
      </Section>

      <Section title="Appearance">
        <p className="mb-2 text-xs text-ink-faint">Theme</p>
        <div className="flex gap-1.5">
          {(["light", "dark", "system"] as ThemeMode[]).map((t) => (
            <button key={t} onClick={() => state.setTheme(t)} className={state.theme === t ? "chip-active" : "chip"}>
              <Icon name={t === "light" ? "sun" : t === "dark" ? "moon" : "settings"} size={13} /> {t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
        <p className="mb-2 mt-4 text-xs text-ink-faint">Text size</p>
        <div className="flex gap-1.5">
          {(["sm", "md", "lg", "xl"] as TextScale[]).map((t) => (
            <button key={t} onClick={() => state.setTextScale(t)} className={state.textScale === t ? "chip-active" : "chip"}>{t.toUpperCase()}</button>
          ))}
        </div>
      </Section>

      <Section title="Accessibility">
        <Toggle label="Reduce motion" checked={state.reduceMotion} onChange={state.setReduceMotion} />
        <Toggle label="High contrast" checked={state.highContrast} onChange={state.setHighContrast} />
      </Section>

      <Section title="Goals & notifications">
        <div className="flex items-center gap-2">
          <label className="text-sm text-ink">Daily goal (minutes)</label>
          <input className="input w-20" type="number" min={5} value={state.dailyGoalMinutes} onChange={(e) => state.setDailyGoalMinutes(parseInt(e.target.value) || 5)} />
        </div>
        <Toggle label="Study reminders" checked={state.notificationsEnabled} onChange={state.setNotificationsEnabled} />
      </Section>

      <Section title="Data">
        <div className="flex flex-col gap-2">
          <button className="btn-secondary" onClick={exportData}><Icon name="download" size={15} /> Export backup</button>
          <button className="btn-secondary" onClick={() => fileRef.current?.click()}><Icon name="upload" size={15} /> Import backup</button>
          <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={(e) => e.target.files?.[0] && importData(e.target.files[0])} />
          <button
            className="btn-secondary !text-red"
            onClick={() => {
              if (confirm("Delete all Nook data on this device? This can't be undone.")) {
                state.resetAllData();
                notify("All data deleted.", "success");
              }
            }}
          >
            <Icon name="trash" size={15} /> Delete all data
          </button>
        </div>
      </Section>

      <p className="text-center text-xs text-ink-faint">Nook — everything is stored locally in your browser.</p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="card p-4">
      <h2 className="mb-3 font-display font-bold text-ink">{title}</h2>
      {children}
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (b: boolean) => void }) {
  return (
    <label className="mt-3 flex items-center justify-between gap-3">
      <span className="text-sm text-ink">{label}</span>
      <button
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-accent" : "bg-surface-2"}`}
        role="switch"
        aria-checked={checked}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-surface shadow-card transition-transform ${checked ? "translate-x-5" : "translate-x-0.5"}`} />
      </button>
    </label>
  );
}

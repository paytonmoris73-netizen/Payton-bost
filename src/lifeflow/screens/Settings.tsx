import { AccountCard } from "../auth/AccountCard";
import { useMemo, useState } from "react";
import { actions, useData } from "../data/store";
import type { ThemeChoice } from "../data/types";
import { BRAND } from "../brand";
import { Button } from "../ui/Button";
import { Glass } from "../ui/Glass";
import { SelectField, TextField } from "../ui/Field";

const THEMES: { id: ThemeChoice; label: string }[] = [
  { id: "system", label: "System" },
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
];

export function Settings() {
  const { settings, tasks, events } = useData();
  const [confirmWipe, setConfirmWipe] = useState(false);
  const zones = useMemo(() => {
    const list = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
    return list.includes(settings.timeZone) ? list : [settings.timeZone, ...list];
  }, [settings.timeZone]);
  const demoCount = tasks.filter((t) => t.demo).length + events.filter((e) => e.demo).length;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Settings</p>
          <h1 className="page-title">Make it yours</h1>
        </div>
      </header>

      <div className="settings-grid">
        <div className="settings-stack">
          <AccountCard />
          <Glass aria-labelledby="profile-h">
            <h2 className="section-title" id="profile-h" style={{ marginBottom: 12 }}>Profile</h2>
            <TextField
              label="Display name"
              value={settings.name}
              maxLength={80}
              autoComplete="given-name"
              hint="Used for your greeting. Saved with your account, or only in this browser in local mode."
              onChange={(e) => actions.updateSettings({ name: e.target.value })}
            />
          </Glass>

          <Glass aria-labelledby="appearance-h">
            <h2 className="section-title" id="appearance-h" style={{ marginBottom: 12 }}>Appearance</h2>
            <div className="setting-row">
              <span className="field-label" id="theme-l">Theme</span>
              <div className="segmented" role="group" aria-labelledby="theme-l">
                {THEMES.map((t) => (
                  <button key={t.id} aria-pressed={settings.theme === t.id} onClick={() => actions.updateSettings({ theme: t.id })}>{t.label}</button>
                ))}
              </div>
            </div>
          </Glass>

          <Glass aria-labelledby="cal-h">
            <h2 className="section-title" id="cal-h" style={{ marginBottom: 12 }}>Time and calendar</h2>
            <div className="form-grid">
              <SelectField className="span-2" label="Time zone" value={settings.timeZone} onChange={(e) => actions.updateSettings({ timeZone: e.target.value })}
                hint="Decides what counts as “today” and the current time.">
                {zones.map((z) => <option key={z} value={z}>{z.replace(/_/g, " ")}</option>)}
              </SelectField>
              <SelectField label="Week starts on" value={String(settings.weekStartsOn)} onChange={(e) => actions.updateSettings({ weekStartsOn: e.target.value === "0" ? 0 : 1 })}>
                <option value="1">Monday</option>
                <option value="0">Sunday</option>
              </SelectField>
              <SelectField label="Time format" value={settings.hour12 ? "12" : "24"} onChange={(e) => actions.updateSettings({ hour12: e.target.value === "12" })}>
                <option value="12">12-hour (2:30 PM)</option>
                <option value="24">24-hour (14:30)</option>
              </SelectField>
            </div>
          </Glass>
        </div>

        <div className="settings-stack">
          <Glass aria-labelledby="voice-h">
            <h2 className="section-title" id="voice-h" style={{ marginBottom: 8 }}>Assistant and voice</h2>
            <label className="check"><input type="checkbox" checked={settings.speakReplies} onChange={(e) => actions.updateSettings({ speakReplies: e.target.checked })} /> Read assistant replies aloud automatically</label>
            <label className="check"><input type="checkbox" checked={settings.sounds} onChange={(e) => actions.updateSettings({ sounds: e.target.checked })} /> Soft sound when you complete something</label>
            <label className="check"><input type="checkbox" checked={settings.haptics} onChange={(e) => actions.updateSettings({ haptics: e.target.checked })} /> Gentle vibration on supported phones</label>
            <p className="field-hint">Uses your browser's built-in speech. Voice choice and speed are in the voice conversation window. Microphone access is only requested when you press Start listening, and LifeFlow never records or keeps audio.</p>
          </Glass>

          <Glass aria-labelledby="data-h">
            <h2 className="section-title" id="data-h" style={{ marginBottom: 8 }}>Your data</h2>
            <p className="page-sub" style={{ marginBottom: 16 }}>
              {BRAND.name} currently saves everything in this browser only. There is no account or sync yet, so clearing your browser data removes it.
              You have {tasks.length} {tasks.length === 1 ? "task" : "tasks"} and {events.length} {events.length === 1 ? "event" : "events"} saved.
            </p>
            <div className="setting-row">
              <div>
                <strong>Demo data</strong>
                <p className="page-sub">{demoCount > 0 ? `${demoCount} sample items are loaded and labelled “Demo”.` : "Add clearly labelled sample tasks and events to explore the app."}</p>
              </div>
              {demoCount > 0
                ? <Button onClick={() => actions.clearDemoData()}>Remove demo data</Button>
                : <Button onClick={() => actions.loadDemoData()}>Load demo data</Button>}
            </div>
            <div className="setting-row">
              <div>
                <strong>Delete all tasks and events</strong>
                <p className="page-sub">This cannot be undone.</p>
              </div>
              {confirmWipe ? (
                <span style={{ display: "flex", gap: 8 }}>
                  <Button variant="danger" onClick={() => { actions.deleteAllContent(); setConfirmWipe(false); }}>Yes, delete everything</Button>
                  <Button variant="ghost" onClick={() => setConfirmWipe(false)}>Cancel</Button>
                </span>
              ) : (
                <Button variant="danger" icon="trash" onClick={() => setConfirmWipe(true)} disabled={tasks.length + events.length === 0}>Delete all</Button>
              )}
            </div>
          </Glass>

          <Glass aria-labelledby="soon-h">
            <h2 className="section-title" id="soon-h" style={{ marginBottom: 8 }}>Not available yet</h2>
            <p className="page-sub">
              Sign-in, cloud sync, calendar sync, notifications, voice and AI reading of uploaded files are not part of this version. They will only appear here once they actually work. The assistant needs an API key on the server: see the Assistant screen.
            </p>
          </Glass>
        </div>
      </div>
    </div>
  );
}

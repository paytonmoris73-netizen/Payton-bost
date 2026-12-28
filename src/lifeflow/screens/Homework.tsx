import { authHeaders } from "../data/supabase/client";
import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { actions, newId, nowIso, useData } from "../data/store";
import { SUBJECTS, type Homework as HW, type HomeworkStatus, type Subject } from "../data/types";
import { addDays, formatDate } from "../lib/dates";
import { setAssistantPrefill } from "../lib/handoff";
import { hrefFor, useRouteParam } from "../lib/route";
import { useNow } from "../lib/useNow";
import { Button } from "../ui/Button";
import { ConfirmButton } from "../ui/ConfirmButton";
import { EmptyState } from "../ui/EmptyState";
import { SelectField, TextArea, TextField } from "../ui/Field";
import { Glass } from "../ui/Glass";
import { Icon } from "../ui/Icon";
import { IconTile } from "../ui/IconTile";
import { PageHead } from "../ui/PageHead";

const STATUS_LABEL: Record<HomeworkStatus, string> = { todo: "To do", doing: "In progress", done: "Done" };
const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT = ["image/png", "image/jpeg", "image/webp", "image/gif", "application/pdf", "text/plain"];

interface Draft { id: string | null; title: string; subject: Subject; className: string; dueDate: string; status: HomeworkStatus; details: string; workspace: string; attachments: HW["attachments"]; taskId: string | null }
const blank = (): Draft => ({ id: null, title: "", subject: "Mathematics", className: "", dueDate: "", status: "todo", details: "", workspace: "", attachments: [], taskId: null });
const toDraft = (h: HW): Draft => ({ id: h.id, title: h.title, subject: h.subject, className: h.className, dueDate: h.dueDate ?? "", status: h.status, details: h.details, workspace: h.workspace, attachments: h.attachments, taskId: h.taskId });
const fmtSize = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

const TONES: Record<string, "blue" | "green" | "purple" | "orange" | "pink" | "teal"> = {
  Mathematics: "pink", Science: "teal", English: "purple", History: "orange", Languages: "green",
};
function dueWords(date: string, today: string) {
  if (date === today) return "Today";
  if (date === addDays(today, 1)) return "Tomorrow";
  return formatDate(date, { weekday: "short", month: "short", day: "numeric" });
}

export function Homework() {
  const { homework, tasks, settings } = useData();
  const { today } = useNow(settings.timeZone);
  const param = useRouteParam();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [subject, setSubject] = useState<Subject | "all">("all");
  const [status, setStatus] = useState<HomeworkStatus | "open" | "all">("all");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const h = homework.find((x) => x.id === param);
    if (h) setDraft(toDraft(h));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [param]);

  const visible = useMemo(
    () => homework
      .filter((h) => (subject === "all" || h.subject === subject) && (status === "all" ? true : status === "open" ? h.status !== "done" : h.status === status))
      .sort((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999")),
    [homework, subject, status],
  );

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => (d ? { ...d, [k]: v } : d));

  const build = (d: Draft, existing?: HW): HW => ({
    id: d.id ?? newId(), title: d.title.trim(), subject: d.subject, className: d.className.trim(), dueDate: d.dueDate || null, status: d.status,
    details: d.details.trim(), workspace: d.workspace, attachments: d.attachments, taskId: d.taskId, createdAt: existing?.createdAt ?? nowIso(), ...(existing?.demo ? { demo: true } : {}),
  });

  const save = (): HW | null => {
    if (!draft) return null;
    if (!draft.title.trim()) { setError("Give the assignment a title."); return null; }
    const existing = draft.id ? homework.find((h) => h.id === draft.id) : undefined;
    const hw = build(draft, existing);
    actions.save("homework", hw);
    setDraft(toDraft(hw));
    setError(null);
    return hw;
  };

  const makeTask = () => {
    const hw = save();
    if (!hw) return;
    const t = actions.addTask({ title: `Homework: ${hw.title}`, description: hw.details, category: "school", priority: "medium", dueDate: hw.dueDate, repeat: "none" });
    actions.save("homework", { ...hw, taskId: t.id });
    setDraft(toDraft({ ...hw, taskId: t.id }));
  };

  const linkedTask = draft?.taskId ? tasks.find((t) => t.id === draft.taskId) : undefined;

  return (
    <div className="page">
      <PageHead eyebrow="Homework" title="Your assignments" sub={`${homework.filter((h) => h.status !== "done").length} open`}
        actions={<Button variant="primary" icon="plus" onClick={() => { setDraft(blank()); setError(null); }}>Add assignment</Button>} />
      <div className="split" data-editing={draft !== null}>
        <div className="split-list stack">
        <Glass pad="sm">
          <div className="segmented" role="group" aria-label="Show assignments" style={{ marginBottom: 12 }}>
            {([["all", "All"], ["open", "Pending"], ["done", "Completed"]] as const).map(([v, l]) => (
              <button key={v} type="button" aria-pressed={status === v} onClick={() => setStatus(v)}>{l}</button>
            ))}
          </div>
          <div className="field" style={{ marginBottom: 12 }}><label className="sr-only" htmlFor="hw-s">Subject</label>
            <select id="hw-s" className="input" value={subject} onChange={(e) => setSubject(e.target.value as Subject | "all")}>
              <option value="all">All subjects</option>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</select></div>
          {visible.length === 0 ? (
            <EmptyState title={homework.length === 0 ? "No assignments yet" : "Nothing here"}
              actions={homework.length === 0 ? <Button variant="primary" icon="plus" onClick={() => setDraft(blank())}>Add an assignment</Button> : undefined}>
              {homework.length === 0 ? "Keep each assignment with its due date, working notes and files in one place." : "No assignments match these filters."}
            </EmptyState>
          ) : (
            <ul className="task-list">
              {visible.map((h) => (
                <li key={h.id}>
                  <button className="note-item hw-row" aria-current={draft?.id === h.id} onClick={() => { setDraft(toDraft(h)); setError(null); }}>
                    <IconTile icon="homework" tone={TONES[h.subject] ?? "blue"} />
                    <span className="hw-body">
                      <span className="task-title">{h.title}</span>
                      <span className="task-meta">
                        {h.dueDate && <span className={h.status !== "done" && h.dueDate < today ? "overdue" : undefined}>{h.status === "done" ? "Done" : h.dueDate < today ? "Overdue · " : "Due "}{h.status === "done" ? "" : dueWords(h.dueDate, today)}</span>}
                        <span className="chip">{h.subject}</span>
                        {h.demo && <span className="chip chip--demo">Demo</span>}
                      </span>
                    </span>
                    {h.status !== "done" && h.dueDate && h.dueDate <= today ? <span className="hw-flag" aria-label="Due today or overdue">!</span> : <Icon name="chevronRight" className="hw-chev" />}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Glass>
        <Glass className="split-scan" tone="strong">
          <span className="scan-ic"><Icon name="camera" width={30} height={30} /></span>
          <h2 className="section-title">Scan homework</h2>
          <p className="page-sub">Take a photo or upload your assignment, then read its text with the assistant when it is set up.</p>
          <Button variant="primary" onClick={() => { setDraft(blank()); setError(null); }}>Scan now</Button>
        </Glass>
        </div>

        <Glass className="split-detail">
          {!draft ? <EmptyState title="Select or add an assignment">Its details, your working space and files open here.</EmptyState> : (
            <form onSubmit={(e) => { e.preventDefault(); save(); }} noValidate>
              <div className="split-back"><Button variant="ghost" icon="chevronLeft" onClick={() => setDraft(null)}>All assignments</Button></div>
              <div className="form-grid">
                <TextField className="span-2" label="Title" value={draft.title} onChange={(e) => set("title", e.target.value)} error={error} autoComplete="off" />
                <SelectField label="Subject" value={draft.subject} onChange={(e) => set("subject", e.target.value as Subject)}>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</SelectField>
                <TextField label="Class (optional)" value={draft.className} onChange={(e) => set("className", e.target.value)} />
                <TextField label="Due date" type="date" value={draft.dueDate} onChange={(e) => set("dueDate", e.target.value)} />
                <SelectField label="Status" value={draft.status} onChange={(e) => set("status", e.target.value as HomeworkStatus)}>
                  {(Object.keys(STATUS_LABEL) as HomeworkStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</SelectField>
                <TextArea className="span-2" label="Assignment details" value={draft.details} onChange={(e) => set("details", e.target.value)} />
                <TextArea className="span-2" label="My workspace: questions and working" value={draft.workspace} onChange={(e) => set("workspace", e.target.value)} rows={6}
                  hint="Write what you're stuck on, or your working. Explanations from the assistant should help you understand, not just give answers." />
              </div>
              <Uploader files={draft.attachments} onChange={(f) => set("attachments", f)} onAppend={(t) => set("workspace", (draft.workspace ? draft.workspace + "\n\n" : "") + t)} />
              <div className="actions-row" style={{ justifyContent: "flex-start", marginTop: 16 }}>
                {linkedTask ? <a className="btn btn--glass btn--sm" href={hrefFor("tasks")}>Linked task: {linkedTask.done ? "done" : "open"}</a>
                  : <Button size="sm" onClick={makeTask}>Create a task for this</Button>}
                {([
                  ["Ask the assistant", "Help me understand this {s} homework. Please explain the ideas step by step rather than just giving the answer."],
                  ["Give me a hint", "Give me a hint for where I'm stuck on this {s} homework, without giving the full answer. Then ask me what I think the next step is."],
                  ["Check my work", "Check my working below. Tell me what is right, point out any mistakes, and explain why, without rewriting the whole thing for me."],
                  ["Explain differently", "I didn't follow the usual explanation. Explain the idea another way, with a simple everyday example."],
                ] as const).map(([label, ask]) => (
                  <a key={label} className="btn btn--glass btn--sm" href={hrefFor("assistant")}
                    onClick={() => setAssistantPrefill(`${ask.replace("{s}", draft.subject)}\n\nAssignment: ${draft.title}\n${draft.details}\n\nMy workspace:\n${draft.workspace}`, "learn")}>
                    <Icon name="assistant" />{label}
                  </a>
                ))}
              </div>
              <div className="dialog-actions">
                {draft.id && <ConfirmButton className="spacer" label="Delete" onConfirm={() => { actions.remove("homework", draft.id as string); setDraft(null); }} />}
                <Button variant="primary" type="submit">Save assignment</Button>
              </div>
            </form>
          )}
        </Glass>
      </div>
    </div>
  );
}

/* ---------- Upload: drag and drop, progress, preview, clear errors ---------- */
/** Shrinks a photo so it uploads quickly and stays well under the server limit. */
async function toJpegBase64(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")?.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.85).split(",")[1];
}

function Uploader({ files, onChange, onAppend }: { files: HW["attachments"]; onChange: (f: HW["attachments"]) => void; onAppend: (text: string) => void }) {
  const picked = useRef<Map<string, File>>(new Map());
  const [reading, setReading] = useState<string | null>(null);
  const [found, setFound] = useState<{ key: string; name: string; text: string } | null>(null);
  const [readError, setReadError] = useState<string | null>(null);

  const readWithAi = async (key: string, name: string) => {
    const f = picked.current.get(key);
    if (!f) return;
    setReading(key); setReadError(null);
    try {
      const data = await toJpegBase64(f);
      const res = await fetch("/api/lifeflow/ai/read-image", { method: "POST", headers: { "Content-Type": "application/json", ...(await authHeaders()) }, body: JSON.stringify({ data, mediaType: "image/jpeg" }) });
      const j = (await res.json().catch(() => null)) as { text?: string; error?: string } | null;
      if (!res.ok || !j?.text) throw new Error(j?.error ?? "The image could not be read.");
      setFound({ key, name, text: j.text });
    } catch (e) {
      setReadError(e instanceof Error ? e.message : "The image could not be read.");
    } finally {
      setReading(null);
    }
  };

  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach(URL.revokeObjectURL), []);

  const handle = (list: FileList | null) => {
    if (!list) return;
    const errs: string[] = [];
    const accepted: HW["attachments"] = [];
    Array.from(list).forEach((f) => {
      if (!ACCEPT.includes(f.type)) { errs.push(`${f.name}: this file type isn't supported. Use an image, PDF or text file.`); return; }
      if (f.size > MAX_BYTES) { errs.push(`${f.name}: larger than 10 MB.`); return; }
      const key = `${f.name}:${f.size}`;
      // Read the file locally to confirm it is readable and show real progress.
      const r = new FileReader();
      r.onprogress = (e) => e.lengthComputable && setProgress((p) => ({ ...p, [key]: e.loaded / e.total }));
      r.onload = () => setProgress((p) => { const { [key]: _, ...rest } = p; return rest; });
      r.onerror = () => { setProgress((p) => { const { [key]: _, ...rest } = p; return rest; }); setErrors((x) => [...x, `${f.name}: could not be read.`]); onChange(files.filter((a) => `${a.name}:${a.size}` !== key)); };
      r.readAsArrayBuffer(f);
      if (f.type.startsWith("image/")) { const u = URL.createObjectURL(f); urls.current.push(u); setPreviews((p) => ({ ...p, [key]: u })); }
      picked.current.set(key, f);
      accepted.push({ name: f.name, size: f.size, type: f.type });
    });
    setErrors(errs);
    if (accepted.length) onChange([...files, ...accepted]);
  };

  const onDrop = (e: DragEvent) => { e.preventDefault(); setOver(false); handle(e.dataTransfer.files); };

  return (
    <div style={{ marginTop: 16 }}>
      <span className="field-label">Files</span>
      <div className="dropzone" data-over={over} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={onDrop}>
        <Icon name="upload" width={28} height={28} />
        <p>Drag files here, or</p>
        <Button size="sm" onClick={() => input.current?.click()}>Choose files</Button>
        <input ref={input} type="file" multiple accept={ACCEPT.join(",")} className="sr-only" aria-label="Choose homework files" onChange={(e) => { handle(e.target.files); e.target.value = ""; }} />
        <small className="field-hint">Images, PDF or text, up to 10 MB each.</small>
      </div>
      <p className="field-hint" style={{ marginTop: 4 }}>Only each file's name and size are saved in this version. File contents are not stored, and are not read by an AI yet.</p>
      {errors.map((e) => <p key={e} className="field-error" role="alert">{e}</p>)}
      <p className="field-hint">"Read with AI" sends that one image to the AI provider you set up on the server, only when you press it. The image is not stored.</p>
      {readError && <p className="field-error" role="alert">{readError}</p>}
      {found && (
        <div className="proposal glass glass--strong glass--pad-sm" role="group" aria-label={`Text found in ${found.name}`}>
          <p className="field-label">Text found in {found.name} (AI-read, may contain mistakes: check it)</p>
          <textarea className="input" rows={6} value={found.text} onChange={(e) => setFound({ ...found, text: e.target.value })} aria-label="Text found in the image" />
          <div className="actions-row" style={{ justifyContent: "flex-start", marginTop: 8 }}>
            <Button variant="primary" size="sm" onClick={() => { onAppend(found.text); setFound(null); }}>Add to my workspace</Button>
            <Button size="sm" variant="ghost" onClick={() => setFound(null)}>Discard</Button>
          </div>
        </div>
      )}
      {files.length > 0 && (
        <ul className="mini-list" style={{ marginTop: 8 }}>
          {files.map((f) => {
            const key = `${f.name}:${f.size}`;
            return (
              <li key={key} className="file-row">
                {previews[key] ? <img src={previews[key]} alt={`Preview of ${f.name}`} className="thumb" /> : <Icon name="homework" />}
                <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name} <small className="field-hint">{fmtSize(f.size)}{!previews[key] && f.type.startsWith("image/") ? " · preview not kept" : ""}</small></span>
                {key in progress && <progress value={progress[key]} max={1} aria-label={`Reading ${f.name}`} />}
                {previews[key] && picked.current.has(key) && <Button size="sm" disabled={reading !== null} aria-label={`Read text in ${f.name} with AI`} onClick={() => void readWithAi(key, f.name)}>{reading === key ? "Reading…" : "Read with AI"}</Button>}
                <Button size="sm" variant="ghost" aria-label={`Remove ${f.name}`} onClick={() => onChange(files.filter((x) => `${x.name}:${x.size}` !== key))}>Remove</Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

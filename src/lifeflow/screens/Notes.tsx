import { useEffect, useMemo, useState } from "react";
import { actions, newId, nowIso, useData } from "../data/store";
import { SUBJECTS, type Note, type Subject } from "../data/types";
import { useRouteParam } from "../lib/route";
import { Button } from "../ui/Button";
import { ConfirmButton } from "../ui/ConfirmButton";
import { EmptyState } from "../ui/EmptyState";
import { SelectField, TextArea, TextField } from "../ui/Field";
import { Glass } from "../ui/Glass";
import { Icon } from "../ui/Icon";
import { IconTile } from "../ui/IconTile";
import { PageHead } from "../ui/PageHead";

interface Draft { id: string | null; title: string; body: string; folder: string; tags: string; subject: Subject | ""; pinned: boolean }
const blank = (): Draft => ({ id: null, title: "", body: "", folder: "", tags: "", subject: "", pinned: false });
const toDraft = (n: Note): Draft => ({ id: n.id, title: n.title, body: n.body, folder: n.folder, tags: n.tags.join(", "), subject: n.subject, pinned: n.pinned });
const parseTags = (s: string) => [...new Set(s.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean))].slice(0, 12);

export function Notes() {
  const { notes } = useData();
  const param = useRouteParam();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [query, setQuery] = useState("");
  const [folder, setFolder] = useState("all");
  const [tag, setTag] = useState("all");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!param) return;
    const n = notes.find((x) => x.id === param);
    if (n) setDraft(toDraft(n));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [param]);

  const folders = useMemo(() => [...new Set(notes.map((n) => n.folder).filter(Boolean))].sort(), [notes]);
  const tags = useMemo(() => [...new Set(notes.flatMap((n) => n.tags))].sort(), [notes]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes
      .filter((n) => (folder === "all" ? true : folder === "none" ? !n.folder : n.folder === folder))
      .filter((n) => tag === "all" || n.tags.includes(tag))
      .filter((n) => !q || `${n.title} ${n.body} ${n.tags.join(" ")}`.toLowerCase().includes(q))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
  }, [notes, query, folder, tag]);

  const save = () => {
    if (!draft) return;
    if (!draft.title.trim() && !draft.body.trim()) { setError("Write a title or some text first."); return; }
    const existing = draft.id ? notes.find((n) => n.id === draft.id) : undefined;
    const note: Note = {
      id: draft.id ?? newId(), title: draft.title.trim() || "Untitled", body: draft.body, folder: draft.folder.trim(), tags: parseTags(draft.tags),
      subject: draft.subject, pinned: draft.pinned, createdAt: existing?.createdAt ?? nowIso(), updatedAt: nowIso(), ...(existing?.demo ? { demo: true } : {}),
    };
    actions.save("notes", note);
    setDraft(toDraft(note));
    setError(null);
  };

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => (d ? { ...d, [k]: v } : d));

  return (
    <div className="page">
      <PageHead eyebrow="Notes" title="Your notes" sub={`${notes.length} ${notes.length === 1 ? "note" : "notes"}`}
        actions={<Button variant="primary" icon="plus" onClick={() => { setDraft(blank()); setError(null); }}>New note</Button>} />
      <div className="split" data-editing={draft !== null}>
        <Glass className="split-list" pad="sm">
          <div className="task-toolbar-row" style={{ marginBottom: 12 }}>
            <div className="field search search-field"><label className="sr-only" htmlFor="note-q">Search notes</label>
              <Icon name="search" className="search-ic" />
              <input id="note-q" className="input" type="search" placeholder="Search notes…" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
            {tags.length > 0 && <div className="field"><label className="sr-only" htmlFor="note-t">Filter by tag</label>
              <select id="note-t" className="input" value={tag} onChange={(e) => setTag(e.target.value)}>
                <option value="all">All tags</option>{tags.map((t) => <option key={t} value={t}>#{t}</option>)}
              </select></div>}
          </div>
          <ul className="folder-list" aria-label="Folders">
            {([["all", "All notes", notes.length], ...folders.map((f) => [f, f, notes.filter((n) => n.folder === f).length] as const), ...(notes.some((n) => !n.folder) && folders.length ? [["none", "No folder", notes.filter((n) => !n.folder).length] as const] : [])] as const).map(([key, label, count], i) => (
              <li key={key}>
                <button type="button" aria-pressed={folder === key} onClick={() => setFolder(key)}>
                  <IconTile icon="folder" tone={(["blue", "purple", "orange", "green", "pink", "teal"] as const)[i % 6]} />
                  <span>{label}</span><b>{count}</b>
                </button>
              </li>
            ))}
          </ul>
          {visible.length === 0 ? (
            <EmptyState title={notes.length === 0 ? "No notes yet" : "No matching notes"}
              actions={notes.length === 0 ? <Button variant="primary" icon="plus" onClick={() => setDraft(blank())}>Write your first note</Button> : undefined}>
              {notes.length === 0 ? "Capture ideas, class notes and anything you want to find later." : "Try a different search, folder or tag."}
            </EmptyState>
          ) : (
            <ul className="task-list">
              {visible.map((n) => (
                <li key={n.id}>
                  <button className="note-item" aria-current={draft?.id === n.id} onClick={() => { setDraft(toDraft(n)); setError(null); }}>
                    <span className="task-title"><IconTile icon="notes" tone="blue" /> {n.pinned && <Icon name="pin" width={14} height={14} aria-label="Pinned" role="img" />} {n.title}</span>
                    <span className="note-snippet">{n.body.slice(0, 90) || "No text"}</span>
                    <span className="task-meta">
                      {n.folder && <span className="chip">{n.folder}</span>}
                      {n.subject && <span className="chip">{n.subject}</span>}
                      {n.tags.map((t) => <span key={t} className="chip">#{t}</span>)}
                      {n.demo && <span className="chip chip--demo">Demo</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Glass>

        <Glass className="split-detail">
          {!draft ? (
            <EmptyState title="Select or create a note">Your note opens here with a clean writing space.</EmptyState>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); save(); }} noValidate>
              <div className="split-back"><Button variant="ghost" icon="chevronLeft" onClick={() => setDraft(null)}>All notes</Button></div>
              <div className="form-grid">
                <TextField className="span-2" label="Title" value={draft.title} onChange={(e) => set("title", e.target.value)} />
                <TextArea className="span-2 editor" label="Note" value={draft.body} onChange={(e) => set("body", e.target.value)} rows={12} />
                <TextField label="Folder" value={draft.folder} list="note-folders" onChange={(e) => set("folder", e.target.value)} hint="Type a new name to create a folder." />
                <datalist id="note-folders">{folders.map((f) => <option key={f} value={f} />)}</datalist>
                <SelectField label="Subject" value={draft.subject} onChange={(e) => set("subject", e.target.value as Subject | "")}>
                  <option value="">None</option>{SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
                </SelectField>
                <TextField className="span-2" label="Tags" value={draft.tags} onChange={(e) => set("tags", e.target.value)} hint="Separate with commas." />
                <label className="check span-2"><input type="checkbox" checked={draft.pinned} onChange={(e) => set("pinned", e.target.checked)} /> Pin to the top</label>
              </div>
              {error && <p className="field-error" role="alert" style={{ marginTop: 8 }}>{error}</p>}
              <div className="dialog-actions">
                {draft.id && <ConfirmButton className="spacer" label="Delete" onConfirm={() => { actions.remove("notes", draft.id as string); setDraft(null); }} />}
                <Button variant="primary" type="submit">Save note</Button>
              </div>
            </form>
          )}
        </Glass>
      </div>
    </div>
  );
}

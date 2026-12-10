import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../store";
import { Icon } from "../components/Icon";
import { notify } from "../components/Toast";
import { generateQuizFromText } from "../textTools";
import { buildStudyPack, serializeStudyPack, parseStudyPack, encodePackCode, decodePackCode, type StudyPackEnvelope } from "../studyPacks";
import type { QuizQuestion } from "../types";

export default function StudyPacks() {
  const nav = useNavigate();
  const notes = useStore((s) => s.notes);
  const decks = useStore((s) => s.decks);
  const flashcards = useStore((s) => s.flashcards);
  const addNote = useStore((s) => s.addNote);
  const createDeck = useStore((s) => s.createDeck);
  const addFlashcards = useStore((s) => s.addFlashcards);

  const [title, setTitle] = useState("");
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([]);
  const [selectedDeckIds, setSelectedDeckIds] = useState<string[]>([]);
  const [includeQuiz, setIncludeQuiz] = useState(false);
  const [built, setBuilt] = useState<{ pack: StudyPackEnvelope; code: string } | null>(null);

  const [pasteCode, setPasteCode] = useState("");
  const [preview, setPreview] = useState<StudyPackEnvelope | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function toggle(list: string[], id: string, setList: (v: string[]) => void) {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  function createPack() {
    const chosenNotes = notes.filter((n) => selectedNoteIds.includes(n.id));
    const chosenDecks = decks.filter((d) => selectedDeckIds.includes(d.id));
    const chosenCards = flashcards.filter((f) => selectedDeckIds.includes(f.deckId));
    let quizQuestions: QuizQuestion[] = [];
    if (includeQuiz) {
      const combinedText = chosenNotes.map((n) => n.body).join("\n\n");
      quizQuestions = generateQuizFromText(combinedText, chosenNotes[0]?.subjectId ?? null, title || "Shared pack", 8);
      if (quizQuestions.length === 0) {
        notify("Couldn't build a quiz from the selected notes — include notes with more text, or turn off the quiz.", "info");
        return;
      }
    }
    if (chosenNotes.length === 0 && chosenDecks.length === 0 && quizQuestions.length === 0) {
      notify("Select at least one note or flashcard deck to share.", "info");
      return;
    }
    const pack = buildStudyPack(title, chosenNotes, chosenDecks, chosenCards, quizQuestions);
    setBuilt({ pack, code: encodePackCode(pack) });
    notify("Study pack created.", "success");
  }

  async function copyCode() {
    if (!built) return;
    try {
      await navigator.clipboard.writeText(built.code);
      notify("Share code copied.", "success");
    } catch {
      notify("Couldn't copy automatically — select and copy the code manually.", "info");
    }
  }

  function downloadPack() {
    if (!built) return;
    const blob = new Blob([serializeStudyPack(built.pack)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nook-pack-${built.pack.title.replace(/\s+/g, "-").toLowerCase().slice(0, 40)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function sharePack() {
    if (!built) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: built.pack.title, text: `Here's a Nook study pack: "${built.pack.title}"\n\nPaste this code in Nook → Study Packs → Import:\n\n${built.code}` });
      } catch {
        /* user cancelled share sheet — not an error */
      }
    } else {
      copyCode();
    }
  }

  function importFromCode() {
    setImportError(null);
    const result = decodePackCode(pasteCode);
    if (!result.ok) {
      setImportError(result.error ?? "Couldn't read that share code.");
      return;
    }
    setPreview(result.pack!);
  }

  function importFromFile(file: File) {
    setImportError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const result = parseStudyPack(String(reader.result));
      if (!result.ok) {
        setImportError(result.error ?? "Couldn't read that file.");
        return;
      }
      setPreview(result.pack!);
    };
    reader.readAsText(file);
  }

  function confirmImport() {
    if (!preview) return;
    for (const n of preview.data.notes) {
      addNote({ title: n.title, subjectId: n.subjectId, body: n.body, sourceImage: n.sourceImage, drawing: n.drawing, images: n.images, audioClips: n.audioClips });
    }
    for (const d of preview.data.decks) {
      const newDeckId = createDeck(d.name, d.subjectId);
      const cards = preview.data.flashcards.filter((f) => f.deckId === d.id).map((f) => ({ front: f.front, back: f.back }));
      if (cards.length) addFlashcards(newDeckId, cards);
    }
    notify(`Imported "${preview.title}".`, "success");
    if (preview.data.quizQuestions.length > 0) {
      nav("/quizzes/play", { state: { questions: preview.data.quizQuestions, topic: preview.title, subjectId: null } });
    }
    setPreview(null);
    setPasteCode("");
  }

  return (
    <div className="flex flex-col gap-5 px-4 py-5">
      <header>
        <h1 className="font-display text-lg font-bold text-ink">Study Packs</h1>
        <p className="text-xs text-ink-soft">
          Bundle notes, flashcards, and a quiz to share with a friend — they import it on their own device. Nook has no realtime server, so this is
          async sharing, not a live simultaneous room.
        </p>
      </header>

      <div className="card space-y-3 p-4">
        <h2 className="font-display text-sm font-bold text-ink">Create a pack</h2>
        <input className="input" placeholder="Pack title (e.g. Unit 3 — Cell Biology)" value={title} onChange={(e) => setTitle(e.target.value)} />

        <p className="text-xs font-bold uppercase tracking-wide text-ink-faint">Notes</p>
        {notes.length === 0 ? (
          <p className="text-xs text-ink-faint">No notes yet.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {notes.map((n) => (
              <button key={n.id} className={selectedNoteIds.includes(n.id) ? "chip-active" : "chip"} onClick={() => toggle(selectedNoteIds, n.id, setSelectedNoteIds)}>
                {n.title || "Untitled"}
              </button>
            ))}
          </div>
        )}

        <p className="text-xs font-bold uppercase tracking-wide text-ink-faint">Flashcard decks</p>
        {decks.length === 0 ? (
          <p className="text-xs text-ink-faint">No decks yet.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {decks.map((d) => (
              <button key={d.id} className={selectedDeckIds.includes(d.id) ? "chip-active" : "chip"} onClick={() => toggle(selectedDeckIds, d.id, setSelectedDeckIds)}>
                {d.name}
              </button>
            ))}
          </div>
        )}

        <label className="flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={includeQuiz} onChange={(e) => setIncludeQuiz(e.target.checked)} />
          Include a quiz generated from the selected notes
        </label>

        <button className="btn-primary w-full" onClick={createPack}>
          <Icon name="stars" size={15} /> Create share pack
        </button>

        {built && (
          <div className="space-y-2 rounded-2xl border border-line/60 bg-surface-2 p-3">
            <p className="text-xs font-semibold text-ink">
              "{built.pack.title}" · {built.pack.data.notes.length} notes · {built.pack.data.decks.length} decks (
              {built.pack.data.flashcards.length} cards) · {built.pack.data.quizQuestions.length} quiz questions
            </p>
            <textarea readOnly className="textarea min-h-[70px] font-mono text-[11px]" value={built.code} onClick={(e) => e.currentTarget.select()} />
            <div className="grid grid-cols-3 gap-2">
              <button className="btn-secondary" onClick={copyCode}><Icon name="copy" size={14} /> Copy</button>
              <button className="btn-secondary" onClick={downloadPack}><Icon name="download" size={14} /> File</button>
              <button className="btn-secondary" onClick={sharePack}><Icon name="upload" size={14} /> Share</button>
            </div>
          </div>
        )}
      </div>

      <div className="card space-y-3 p-4">
        <h2 className="font-display text-sm font-bold text-ink">Import a pack</h2>
        <textarea className="textarea min-h-[70px] font-mono text-[11px]" placeholder="Paste a share code here…" value={pasteCode} onChange={(e) => setPasteCode(e.target.value)} />
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-secondary" onClick={importFromCode} disabled={!pasteCode.trim()}>
            Import from code
          </button>
          <button className="btn-secondary" onClick={() => fileRef.current?.click()}>
            <Icon name="upload" size={14} /> Import file
          </button>
          <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={(e) => e.target.files?.[0] && importFromFile(e.target.files[0])} />
        </div>
        {importError && <p className="text-xs text-red">{importError}</p>}

        {preview && (
          <div className="space-y-2 rounded-2xl border border-accent/40 bg-accent-soft/40 p-3">
            <p className="text-sm font-semibold text-ink">"{preview.title}"</p>
            <p className="text-xs text-ink-soft">
              {preview.data.notes.length} notes · {preview.data.decks.length} decks ({preview.data.flashcards.length} cards) · {preview.data.quizQuestions.length} quiz questions
            </p>
            <button className="btn-primary w-full" onClick={confirmImport}>
              Add to my notes &amp; flashcards
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

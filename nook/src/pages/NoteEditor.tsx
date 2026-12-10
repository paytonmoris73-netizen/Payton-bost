import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useStore, useAllSubjects } from "../store";
import { Icon } from "../components/Icon";
import { Modal } from "../components/Modal";
import { notify } from "../components/Toast";
import { Whiteboard } from "../components/Whiteboard";
import { buildMindMap, buildStudyGuide, generateFlashcards, generateQuizFromText, keyTerms, summarize } from "../textTools";
import { buildOfflineLesson } from "../lessonEngine";
import { fetchAiLesson, LessonApiError } from "../lessonApi";
import { speak, stopSpeech, pauseSpeech, resumeSpeech, speechSupported } from "../speech";
import { uid } from "../lib";
import type { DrawAction, QuizQuestion } from "../types";

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

type Panel = null | "summary" | "guide" | "mindmap" | "everything";

export default function NoteEditor() {
  const { id } = useParams();
  const nav = useNavigate();
  const notes = useStore((s) => s.notes);
  const updateNote = useStore((s) => s.updateNote);
  const deleteNote = useStore((s) => s.deleteNote);
  const createDeck = useStore((s) => s.createDeck);
  const addFlashcards = useStore((s) => s.addFlashcards);
  const addNote = useStore((s) => s.addNote);
  const createConversation = useStore((s) => s.createConversation);
  const setConversationNote = useStore((s) => s.setConversationNote);
  const addMessage = useStore((s) => s.addMessage);
  const addLesson = useStore((s) => s.addLesson);
  const subjects = useAllSubjects();

  const note = notes.find((n) => n.id === id);
  const [panel, setPanel] = useState<Panel>(null);
  const [expandedNode, setExpandedNode] = useState<string | null>(null);
  const [everything, setEverything] = useState<{ deckId: string | null; cardCount: number; questions: QuizQuestion[] } | null>(null);
  const [selection, setSelection] = useState("");
  const [simplified, setSimplified] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [buildingLesson, setBuildingLesson] = useState(false);
  const [lessonError, setLessonError] = useState<string | null>(null);
  const [drawOpen, setDrawOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordStartRef = useRef(0);
  const zeroElapsed = useRef(() => 0).current;

  useEffect(
    () => () => {
      stopSpeech();
      mediaRecorderRef.current?.stop();
    },
    [],
  );

  if (!note) {
    return (
      <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
        <p className="text-ink-soft">This note no longer exists.</p>
        <button className="btn-primary" onClick={() => nav("/notes")}>Back to Notes</button>
      </div>
    );
  }

  const canUseTools = note.body.trim().length > 30;
  const guide = useMemo(() => (canUseTools ? buildStudyGuide(note.body, note.subjectId, note.title) : null), [note.body, note.subjectId, note.title, canUseTools]);
  const mindMap = useMemo(() => (canUseTools ? buildMindMap(note.title || "Note", note.body) : null), [note.body, note.title, canUseTools]);

  function makeFlashcards() {
    const cards = generateFlashcards(note!.body, 12);
    if (cards.length === 0) {
      notify("Add a bit more text first — I need a few sentences to build cards from.", "info");
      return;
    }
    const deckId = createDeck(note!.title || "Note deck", note!.subjectId, note!.id);
    addFlashcards(deckId, cards);
    notify(`Created ${cards.length} flashcards.`, "success");
    nav(`/flashcards/${deckId}`);
  }

  function makeQuiz() {
    const questions = generateQuizFromText(note!.body, note!.subjectId, note!.title, 8);
    if (questions.length === 0) {
      notify("Add a bit more text first — I need a few sentences to build a quiz from.", "info");
      return;
    }
    nav("/quizzes/play", { state: { questions, topic: note!.title, subjectId: note!.subjectId } });
  }

  function toggleReadAloud() {
    if (!speechSupported()) {
      notify("Your browser doesn't support read-aloud.", "info");
      return;
    }
    if (speaking && !paused) {
      pauseSpeech();
      setPaused(true);
      return;
    }
    if (speaking && paused) {
      resumeSpeech();
      setPaused(false);
      return;
    }
    setSpeaking(true);
    setPaused(false);
    speak(note!.body, {
      onEnd: () => {
        setSpeaking(false);
        setPaused(false);
      },
    });
  }

  async function buildVisualLesson() {
    setLessonError(null);
    setBuildingLesson(true);
    try {
      const offline = buildOfflineLesson({ topic: note!.title || "Untitled note", subjectId: note!.subjectId, context: note!.body });
      if (offline) {
        const lessonId = addLesson(offline);
        nav(`/learn/lessons/${lessonId}`);
        return;
      }
      const ai = await fetchAiLesson({ topic: note!.title || "Untitled note", subjectId: note!.subjectId });
      const lessonId = addLesson(ai);
      nav(`/learn/lessons/${lessonId}`);
    } catch (e) {
      setLessonError(e instanceof LessonApiError ? e.message : "Couldn't build a visual lesson from this right now.");
    } finally {
      setBuildingLesson(false);
    }
  }

  function onImageSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    blobToDataUrl(file).then((dataUrl) => {
      updateNote(note!.id, { images: [...(note!.images ?? []), dataUrl] });
    });
  }

  function removeImage(index: number) {
    updateNote(note!.id, { images: (note!.images ?? []).filter((_, i) => i !== index) });
  }

  function addDrawingStroke(a: DrawAction) {
    updateNote(note!.id, { drawing: [...(note!.drawing ?? []), a] });
  }

  function clearDrawing() {
    updateNote(note!.id, { drawing: [] });
  }

  async function startRecording() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      notify("Voice memos aren't supported in this browser.", "info");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        const dataUrl = await blobToDataUrl(blob);
        const durationSec = Math.max(1, Math.round((Date.now() - recordStartRef.current) / 1000));
        updateNote(note!.id, { audioClips: [...(note!.audioClips ?? []), { id: uid(), dataUrl, durationSec, createdAt: Date.now() }] });
      };
      mediaRecorderRef.current = rec;
      recordStartRef.current = Date.now();
      rec.start();
      setRecording(true);
    } catch {
      notify("Couldn't access the microphone — check your browser's permission settings.", "error");
    }
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current = null;
    setRecording(false);
  }

  function removeAudioClip(clipId: string) {
    updateNote(note!.id, { audioClips: (note!.audioClips ?? []).filter((c) => c.id !== clipId) });
  }

  function teachMe() {
    const convoId = createConversation(note!.subjectId, note!.title);
    setConversationNote(convoId, note!.id);
    nav(`/learn/${convoId}`);
  }

  function saveGuideAsNote() {
    if (!guide) return;
    const body = [
      `## Quick Overview\n${guide.overview}`,
      `## Key Concepts\n${guide.concepts.map((c) => `- ${c}`).join("\n")}`,
      guide.terms.length ? `## Important Terms\n${guide.terms.map((t) => `- **${t.term}** — ${t.def}`).join("\n")}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");
    addNote({ title: `${note!.title} — Study Guide`, subjectId: note!.subjectId, body });
    notify("Study guide saved as a new note.", "success");
  }

  function generateEverything() {
    const cards = generateFlashcards(note!.body, 12);
    let deckId: string | null = null;
    if (cards.length) {
      deckId = createDeck(note!.title || "Note deck", note!.subjectId, note!.id);
      addFlashcards(deckId, cards);
    }
    const questions = generateQuizFromText(note!.body, note!.subjectId, note!.title, 8);
    saveGuideAsNote();
    setEverything({ deckId, cardCount: cards.length, questions });
    setPanel("everything");
    notify("Generated your full study package.", "success");
  }

  function explainSelection() {
    const convoId = createConversation(note!.subjectId, note!.title);
    setConversationNote(convoId, note!.id);
    addMessage(convoId, { role: "user", text: `Explain this: "${selection}"` });
    nav(`/learn/${convoId}`);
  }

  function simplifySelection() {
    setSimplified(summarize(selection, 2));
  }

  function quizSelection() {
    const questions = generateQuizFromText(selection, note!.subjectId, note!.title, 5);
    if (questions.length === 0) {
      notify("That selection's too short to quiz on — try selecting more text.", "info");
      return;
    }
    nav("/quizzes/play", { state: { questions, topic: note!.title, subjectId: note!.subjectId } });
  }

  function flashcardSelection() {
    const cards = generateFlashcards(selection, 6);
    if (cards.length === 0) {
      notify("Couldn't find clear facts in that selection to build cards from.", "info");
      return;
    }
    const deckId = createDeck(note!.title || "Note deck", note!.subjectId, note!.id);
    addFlashcards(deckId, cards);
    notify(`Created ${cards.length} flashcards from your selection.`, "success");
    nav(`/flashcards/${deckId}`);
  }

  return (
    <div className="flex flex-col gap-4 px-4 pb-6 pt-6">
      <div className="flex items-center justify-between">
        <button className="flex items-center gap-1.5 text-sm font-semibold text-ink-soft" onClick={() => nav("/notes")}>
          <Icon name="arrow-left" size={16} /> Notes
        </button>
        <button className="icon-btn" onClick={() => { deleteNote(note.id); nav("/notes"); }} aria-label="Delete note">
          <Icon name="trash" size={16} />
        </button>
      </div>

      <input
        className="font-display text-xl font-bold text-ink outline-none"
        value={note.title}
        placeholder="Untitled note"
        onChange={(e) => updateNote(note.id, { title: e.target.value })}
      />

      <div className="flex flex-wrap gap-1.5">
        {subjects.map((s) => (
          <button key={s.id} onClick={() => updateNote(note.id, { subjectId: note.subjectId === s.id ? null : s.id })} className={note.subjectId === s.id ? "chip-active" : "chip"}>
            {s.emoji} {s.name}
          </button>
        ))}
      </div>

      <textarea
        className="textarea min-h-[220px] flex-1"
        placeholder="Type or paste your notes here…"
        value={note.body}
        onChange={(e) => updateNote(note.id, { body: e.target.value })}
        onSelect={(e) => {
          const el = e.currentTarget;
          const sel = el.value.slice(el.selectionStart, el.selectionEnd).trim();
          setSelection(sel.length > 3 ? sel : "");
        }}
      />

      {selection && (
        <div className="card-flat flex flex-wrap items-center gap-2 p-3">
          <span className="min-w-0 flex-1 truncate text-xs text-ink-soft">"{selection}"</span>
          <button className="chip" onClick={explainSelection}>Explain</button>
          <button className="chip" onClick={simplifySelection}>Simplify</button>
          <button className="chip" onClick={quizSelection}>Quiz me</button>
          <button className="chip" onClick={flashcardSelection}>Flashcard</button>
          <button className="icon-btn h-7 w-7" onClick={() => setSelection("")} aria-label="Dismiss selection menu">
            <Icon name="x" size={12} />
          </button>
        </div>
      )}

      {note.sourceImage && (
        <img src={note.sourceImage} alt="Source scan" className="max-h-48 w-full rounded-xl object-cover" />
      )}

      {(note.images?.length ?? 0) > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {note.images!.map((src, i) => (
            <div key={i} className="group relative">
              <img src={src} alt="" className="aspect-square w-full rounded-xl object-cover" />
              <button
                className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-ink/70 text-white"
                onClick={() => removeImage(i)}
                aria-label="Remove image"
              >
                <Icon name="x" size={12} />
              </button>
            </div>
          ))}
        </div>
      )}

      {(note.audioClips?.length ?? 0) > 0 && (
        <div className="space-y-2">
          {note.audioClips!.map((clip) => (
            <div key={clip.id} className="card-flat flex items-center gap-2 p-2.5">
              <audio controls src={clip.dataUrl} className="h-9 flex-1" />
              <span className="text-xs text-ink-faint">{clip.durationSec}s</span>
              <button className="icon-btn h-7 w-7" onClick={() => removeAudioClip(clip.id)} aria-label="Delete voice memo">
                <Icon name="trash" size={12} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button className="chip" onClick={() => fileInputRef.current?.click()}>
          <Icon name="image" size={14} /> Add image
        </button>
        <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={onImageSelected} />
        <button className={recording ? "chip-active" : "chip"} onClick={recording ? stopRecording : startRecording}>
          <Icon name={recording ? "mic-off" : "mic"} size={14} /> {recording ? "Stop recording" : "Record voice memo"}
        </button>
        <button className={drawOpen ? "chip-active" : "chip"} onClick={() => setDrawOpen((v) => !v)}>
          <Icon name="edit" size={14} /> {drawOpen ? "Hide drawing" : "Draw"}
        </button>
      </div>

      {drawOpen && (
        <div className="space-y-2">
          <Whiteboard actions={[]} getElapsedMs={zeroElapsed} annotations={note.drawing ?? []} onAddAnnotation={addDrawingStroke} drawMode className="min-h-[220px]" />
          <button className="chip" onClick={clearDrawing} disabled={!note.drawing?.length}>
            Clear drawing
          </button>
        </div>
      )}

      <div>
        <h2 className="mb-2 font-display text-base font-bold text-ink">AI actions</h2>
        {!canUseTools && <p className="mb-2 text-xs text-ink-faint">Add a few sentences of notes to unlock these.</p>}
        <button disabled={!canUseTools} onClick={generateEverything} className="btn-primary mb-2.5 w-full disabled:opacity-40">
          <Icon name="stars" size={16} /> Generate everything
        </button>
        <div className="grid grid-cols-2 gap-2.5">
          <ToolButton icon="sparkle" label="Summarize" disabled={!canUseTools} onClick={() => setPanel("summary")} />
          <ToolButton icon="cards" label="Make flashcards" disabled={!canUseTools} onClick={makeFlashcards} />
          <ToolButton icon="quiz" label="Create quiz" disabled={!canUseTools} onClick={makeQuiz} />
          <ToolButton icon="book" label="Study guide" disabled={!canUseTools} onClick={() => setPanel("guide")} />
          <ToolButton icon="map" label="Mind map" disabled={!canUseTools} onClick={() => setPanel("mindmap")} />
          <ToolButton icon="sparkle" label="Teach me this" disabled={!canUseTools} onClick={teachMe} />
          <ToolButton
            icon={speaking && !paused ? "pause" : "volume"}
            label={speaking && !paused ? "Pause reading" : speaking && paused ? "Resume reading" : "Read aloud"}
            disabled={!canUseTools}
            onClick={toggleReadAloud}
          />
          <ToolButton icon="layers" label={buildingLesson ? "Building…" : "Visual lesson"} disabled={!canUseTools || buildingLesson} onClick={buildVisualLesson} />
        </div>
        {lessonError && <p className="mt-2 text-xs text-red">{lessonError}</p>}
      </div>

      <Modal open={panel === "summary"} onClose={() => setPanel(null)} title="Quick Summary">
        <p className="text-sm leading-relaxed text-ink">{summarize(note.body, 4)}</p>
        <p className="mt-3 text-xs font-bold uppercase tracking-wide text-ink-faint">Key terms</p>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {keyTerms(note.body, 8).map((t) => (
            <span key={t} className="pill">{t}</span>
          ))}
        </div>
      </Modal>

      <Modal open={panel === "guide"} onClose={() => setPanel(null)} title="Study Guide" wide>
        {guide && (
          <div className="space-y-4 text-sm">
            <section>
              <h3 className="mb-1 font-display font-bold text-ink">Quick Overview</h3>
              <p className="text-ink-soft">{guide.overview}</p>
            </section>
            <section>
              <h3 className="mb-1 font-display font-bold text-ink">Key Concepts</h3>
              <div className="flex flex-wrap gap-1.5">{guide.concepts.map((c) => <span key={c} className="pill">{c}</span>)}</div>
            </section>
            {guide.terms.length > 0 && (
              <section>
                <h3 className="mb-1 font-display font-bold text-ink">Important Terms</h3>
                <ul className="space-y-1">
                  {guide.terms.map((t) => (
                    <li key={t.term}><span className="font-semibold text-ink">{t.term}</span> <span className="text-ink-soft">— {t.def}</span></li>
                  ))}
                </ul>
              </section>
            )}
            <section>
              <h3 className="mb-1 font-display font-bold text-ink">Practice Questions</h3>
              <ol className="list-decimal space-y-1 pl-4 text-ink-soft">
                {guide.practiceQuestions.map((q) => <li key={q.id}>{q.prompt}</li>)}
              </ol>
            </section>
            <button className="btn-primary w-full" onClick={saveGuideAsNote}>Save to Notes</button>
          </div>
        )}
      </Modal>

      <Modal open={panel === "everything"} onClose={() => setPanel(null)} title="Your Study Package" wide>
        {everything && (
          <div className="space-y-3 text-sm">
            <p className="text-ink-soft">
              Built from "{note.title}": a study guide (saved to Notes), {everything.cardCount} flashcard{everything.cardCount === 1 ? "" : "s"}, a{" "}
              {everything.questions.length}-question quiz, and an interactive mind map.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {everything.deckId && (
                <button className="btn-secondary" onClick={() => nav(`/flashcards/${everything.deckId}`)}>
                  Study flashcards
                </button>
              )}
              {everything.questions.length > 0 && (
                <button
                  className="btn-secondary"
                  onClick={() => nav("/quizzes/play", { state: { questions: everything.questions, topic: note.title, subjectId: note.subjectId } })}
                >
                  Take quiz
                </button>
              )}
              <button className="btn-secondary" onClick={() => setPanel("guide")}>View study guide</button>
              <button className="btn-secondary" onClick={() => setPanel("mindmap")}>View mind map</button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!simplified} onClose={() => setSimplified(null)} title="Simplified">
        <p className="text-sm leading-relaxed text-ink">{simplified}</p>
      </Modal>

      <Modal open={panel === "mindmap"} onClose={() => { setPanel(null); setExpandedNode(null); }} title="Mind Map">
        {mindMap && (
          <div className="flex flex-col items-center gap-4 py-2">
            <div className="rounded-2xl bg-accent px-4 py-2.5 font-display font-bold text-on-accent">{mindMap.label}</div>
            <div className="flex flex-wrap justify-center gap-2.5">
              {mindMap.children.map((c) => (
                <button key={c.id} onClick={() => setExpandedNode(expandedNode === c.id ? null : c.id)} className={`card-flat px-3.5 py-2 text-sm font-semibold ${expandedNode === c.id ? "border border-accent" : ""}`}>
                  {c.label}
                </button>
              ))}
            </div>
            {expandedNode && (
              <p className="max-w-sm text-center text-sm text-ink-soft">
                Tap another node to compare, or open this topic from Quiz/Flashcards to practice it directly.
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

function ToolButton({ icon, label, onClick, disabled }: { icon: Parameters<typeof Icon>[0]["name"]; label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button disabled={disabled} onClick={onClick} className="card press flex flex-col items-center gap-2 px-3 py-4 text-center disabled:opacity-40">
      <Icon name={icon} size={19} className="text-accent-dark" />
      <span className="text-xs font-semibold text-ink">{label}</span>
    </button>
  );
}

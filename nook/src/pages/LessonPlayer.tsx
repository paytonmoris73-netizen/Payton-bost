import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useStore, useAllSubjects } from "../store";
import { Icon } from "../components/Icon";
import { Whiteboard } from "../components/Whiteboard";
import { useLessonClock } from "../useLessonClock";
import { speak, stopSpeech, pauseSpeech, resumeSpeech, getVoicesAsync, speechSupported } from "../speech";
import { subjectEmoji } from "../data";
import { uid } from "../lib";
import { XP } from "../gamify";
import { notify } from "../components/Toast";
import { generateFlashcards, generateQuizFromText } from "../textTools";
import type { DrawAction, QuizAttempt, QuizQuestion } from "../types";

const SOURCE_LABEL: Record<string, string> = {
  builtin: "Verified lesson",
  math: "Worked out live from the real steps",
  notes: "Built from your notes",
  ai: "AI-generated — double-check anything load-bearing",
};
const SPEEDS = [0.75, 1, 1.25, 1.5];

export default function LessonPlayer() {
  const { id } = useParams();
  const nav = useNavigate();
  const lesson = useStore((s) => s.lessons.find((l) => l.id === id));
  const subjects = useAllSubjects();
  const recordQuizResult = useStore((s) => s.recordQuizResult);
  const addXp = useStore((s) => s.addXp);
  const createConversation = useStore((s) => s.createConversation);
  const addNote = useStore((s) => s.addNote);
  const createDeck = useStore((s) => s.createDeck);
  const addFlashcards = useStore((s) => s.addFlashcards);

  const [sectionIndex, setSectionIndex] = useState(0);
  const [drawMode, setDrawMode] = useState(false);
  const [annotations, setAnnotations] = useState<DrawAction[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceURI, setVoiceURI] = useState("");
  const [rate, setRate] = useState(1);
  const [revealCheck, setRevealCheck] = useState(false);
  const [given, setGiven] = useState("");
  const [answered, setAnswered] = useState(false);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [finished, setFinished] = useState(false);
  const [boundary, setBoundary] = useState<{ index: number; length: number } | null>(null);
  const lastBucket = useRef(-1);

  const clock = useLessonClock((ms) => {
    const bucket = Math.floor(ms / 100);
    if (bucket !== lastBucket.current) {
      lastBucket.current = bucket;
      setElapsed(ms);
    }
  });

  useEffect(() => {
    if (speechSupported()) getVoicesAsync().then(setVoices);
    return () => stopSpeech();
  }, []);

  const section = lesson?.sections[sectionIndex];
  const isLast = !!lesson && sectionIndex === lesson.sections.length - 1;

  useEffect(() => {
    if (!section) return;
    if (clock.isPlaying && elapsed >= section.durationMs) {
      clock.pause();
      if (section.knowledgeCheck) setRevealCheck(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsed, section?.id]);

  function speakCurrent() {
    if (!section || !speechSupported()) return;
    const voice = voices.find((v) => v.voiceURI === voiceURI);
    setBoundary(null);
    speak(section.narration, {
      rate,
      voice,
      onBoundary: (index, length) => setBoundary({ index, length }),
    });
  }

  function togglePlay() {
    if (clock.isPlaying) {
      clock.pause();
      pauseSpeech();
    } else {
      clock.play();
      if (speechSupported() && window.speechSynthesis.paused) resumeSpeech();
      else speakCurrent();
    }
  }

  function goToSection(i: number) {
    stopSpeech();
    clock.pause();
    clock.seekTo(0);
    setElapsed(0);
    setBoundary(null);
    setRevealCheck(false);
    setAnswered(false);
    setGiven("");
    setAnnotations([]);
    setSectionIndex(i);
  }

  function askAboutScene() {
    if (!lesson || !section) return;
    const convoId = createConversation(lesson.subjectId, lesson.topic);
    const question = `I'm looking at the "${section.title}" part of a lesson on ${lesson.topic}. Here's what it covers: ${section.narration} Can you explain this a different way, or go deeper?`;
    nav(`/learn/${convoId}?ask=${encodeURIComponent(question)}`);
  }

  function exportToNotes() {
    if (!lesson) return;
    const body = [
      ...lesson.sections.map(
        (s) => `## ${s.title}\n\n${s.narration}${s.vocabulary && s.vocabulary.length > 0 ? `\n\n${s.vocabulary.map((v) => `**${v.term}**: ${v.def}`).join("\n")}` : ""}`,
      ),
      `## Takeaways\n\n${lesson.takeaways.map((t) => `- ${t}`).join("\n")}`,
    ].join("\n\n");
    const noteId = addNote({ title: lesson.topic, subjectId: lesson.subjectId, body });
    notify("Saved to your notes", "success");
    nav(`/notes/${noteId}`);
  }

  function makeFlashcards() {
    if (!lesson) return;
    const vocab = lesson.sections.flatMap((s) => s.vocabulary ?? []);
    const cards = vocab.length > 0 ? vocab.map((v) => ({ front: v.term, back: v.def })) : generateFlashcards(lesson.sections.map((s) => s.narration).join(" "), 10).map((c) => ({ front: c.front, back: c.back }));
    if (cards.length === 0) {
      notify("Not enough here to make flashcards from.", "info");
      return;
    }
    const deckId = createDeck(`${lesson.topic} (lesson)`, lesson.subjectId);
    addFlashcards(deckId, cards);
    notify(`Created ${cards.length} flashcards`, "success");
    nav(`/flashcards/${deckId}`);
  }

  function makeQuiz() {
    if (!lesson) return;
    const fromChecks = lesson.sections.map((s) => s.knowledgeCheck).filter((q): q is QuizQuestion => !!q);
    const text = lesson.sections.map((s) => s.narration).join(" ");
    const supplement = fromChecks.length < 4 ? generateQuizFromText(text, lesson.subjectId, lesson.topic, 8 - fromChecks.length) : [];
    const questions = [...fromChecks, ...supplement];
    if (questions.length === 0) {
      notify("Not enough here to quiz on.", "info");
      return;
    }
    nav("/quizzes/play", { state: { questions, topic: lesson.topic, subjectId: lesson.subjectId } });
  }

  function replaySection() {
    goToSection(sectionIndex);
  }

  function submitAnswer(value: string) {
    if (!section?.knowledgeCheck || answered) return;
    const check = section.knowledgeCheck;
    const correct = value.trim().toLowerCase() === check.answer.trim().toLowerCase();
    setGiven(value);
    setAnswered(true);
    setAttempts((prev) => [...prev, { id: uid(), questionId: check.id, question: check, givenAnswer: value, correct, at: Date.now() }]);
  }

  function finishLesson() {
    if (!lesson) return;
    if (attempts.length > 0) recordQuizResult(lesson.subjectId, lesson.topic, attempts, "practice");
    addXp(XP.lessonCompleted);
    setFinished(true);
    stopSpeech();
    clock.pause();
  }

  function advance() {
    if (!lesson) return;
    if (isLast) finishLesson();
    else goToSection(sectionIndex + 1);
  }

  if (!lesson) {
    return (
      <div className="flex flex-col items-center gap-3 px-4 pt-20 text-center">
        <p className="text-ink-soft">This lesson doesn't exist (anymore).</p>
        <button className="btn-secondary" onClick={() => nav("/learn/lessons")}>Back to lessons</button>
      </div>
    );
  }

  const caption = section ? renderCaption(section.narration, boundary) : null;
  const canCheckAdvance = !section?.knowledgeCheck || answered;

  return (
    <div className="flex flex-col gap-4 px-4 pb-8 pt-6">
      <div className="flex items-center gap-3">
        <button className="icon-btn" aria-label="Back" onClick={() => nav("/learn/lessons")}>
          <Icon name="arrow-left" size={18} />
        </button>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-base">{subjectEmoji(lesson.subjectId, subjects)}</span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-lg font-bold text-ink">{lesson.topic}</h1>
          <p className="text-xs text-ink-faint">{SOURCE_LABEL[lesson.source]}</p>
        </div>
      </div>

      <div className="flex items-center justify-center gap-1.5">
        {lesson.sections.map((s, i) => (
          <button
            key={s.id}
            aria-label={`Go to section ${i + 1}: ${s.title}`}
            onClick={() => goToSection(i)}
            className={`h-2 flex-1 rounded-full transition-colors ${i === sectionIndex ? "bg-accent" : i < sectionIndex ? "bg-accent/40" : "bg-line"}`}
          />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          className={drawMode ? "chip-active" : "chip"}
          onClick={() => {
            if (!drawMode && clock.isPlaying) {
              clock.pause();
              pauseSpeech();
            }
            setDrawMode((v) => !v);
          }}
          disabled={finished}
        >
          <Icon name="edit" size={14} /> Draw
        </button>
        <button className="chip" onClick={askAboutScene} disabled={finished || !section}>
          <Icon name="sparkle" size={14} /> Ask AI
        </button>
        <button className="chip" onClick={exportToNotes}>
          <Icon name="note" size={14} /> Export notes
        </button>
        <button className="chip" onClick={makeFlashcards}>
          <Icon name="cards" size={14} /> Flashcards
        </button>
        <button className="chip" onClick={makeQuiz}>
          <Icon name="quiz" size={14} /> Quiz
        </button>
      </div>

      {!finished && section && (
        <>
          <Whiteboard actions={section.actions} getElapsedMs={clock.getElapsedMs} annotations={annotations} onAddAnnotation={(a) => setAnnotations((prev) => [...prev, a])} drawMode={drawMode} />

          <div className="h-1 w-full overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${Math.min(100, (elapsed / Math.max(1, section.durationMs)) * 100)}%` }} />
          </div>

          <div className="card p-4">
            <h2 className="mb-1 font-display text-sm font-bold text-ink">{section.title}</h2>
            <p className="text-sm leading-relaxed text-ink-soft">{caption}</p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button className="icon-btn" aria-label="Replay section" onClick={replaySection}>
              <Icon name="refresh" size={18} />
            </button>
            <button className="icon-btn" aria-label="Previous section" onClick={() => goToSection(Math.max(0, sectionIndex - 1))} disabled={sectionIndex === 0}>
              <Icon name="chevron-left" size={18} />
            </button>
            <button className="icon-btn bg-accent text-on-accent" aria-label={clock.isPlaying ? "Pause" : "Play"} onClick={togglePlay}>
              <Icon name={clock.isPlaying ? "pause" : "play"} size={20} />
            </button>
            <button className="icon-btn" aria-label="Next section" onClick={() => canCheckAdvance && goToSection(Math.min(lesson.sections.length - 1, sectionIndex + 1))} disabled={sectionIndex === lesson.sections.length - 1 || !canCheckAdvance}>
              <Icon name="chevron-right" size={18} />
            </button>
            <div className="ml-1 flex gap-1">
              {SPEEDS.map((sp) => (
                <button key={sp} onClick={() => setRate(sp)} className={rate === sp ? "chip-active" : "chip"}>
                  {sp}×
                </button>
              ))}
            </div>
          </div>

          {speechSupported() && voices.length > 0 && (
            <select className="input text-sm" value={voiceURI} onChange={(e) => setVoiceURI(e.target.value)} aria-label="Narration voice">
              <option value="">Default voice</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          )}

          {section.vocabulary && section.vocabulary.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {section.vocabulary.map((v) => (
                <span key={v.term} className="pill bg-accent-soft text-accent-dark" title={v.def}>
                  {v.term}
                </span>
              ))}
            </div>
          )}

          {revealCheck && section.knowledgeCheck && (
            <KnowledgeCheckCard
              prompt={section.knowledgeCheck.prompt}
              choices={section.knowledgeCheck.choices}
              explanation={section.knowledgeCheck.explanation}
              correctAnswer={section.knowledgeCheck.answer}
              answered={answered}
              given={given}
              onSubmit={submitAnswer}
            />
          )}

          {(canCheckAdvance || revealCheck) && (
            <button className="btn-primary w-full justify-center" onClick={advance} disabled={revealCheck && !answered}>
              {isLast ? "Finish lesson" : "Next section"} <Icon name="arrow-right" size={16} />
            </button>
          )}
        </>
      )}

      {finished && (
        <div className="card flex flex-col gap-4 p-5">
          <div className="flex items-center gap-2 text-green">
            <Icon name="check" size={22} />
            <h2 className="font-display text-lg font-bold text-ink">Lesson complete</h2>
          </div>
          <div>
            <h3 className="mb-1.5 text-sm font-semibold text-ink">Key takeaways</h3>
            <ul className="flex flex-col gap-1.5">
              {lesson.takeaways.map((t, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-ink-soft">
                  <Icon name="bookmark" size={14} className="mt-0.5 shrink-0 text-accent-dark" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex gap-2">
            <button className="btn-secondary flex-1" onClick={replaySectionsFromStart}>
              Watch again
            </button>
            <button className="btn-primary flex-1 justify-center" onClick={() => nav("/learn/lessons")}>
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );

  function replaySectionsFromStart() {
    setFinished(false);
    setAttempts([]);
    goToSection(0);
  }
}

function renderCaption(narration: string, boundary: { index: number; length: number } | null) {
  if (!boundary || boundary.length <= 0) return narration;
  const before = narration.slice(0, boundary.index);
  const word = narration.slice(boundary.index, boundary.index + boundary.length);
  const after = narration.slice(boundary.index + boundary.length);
  return (
    <>
      {before}
      <mark className="rounded bg-accent-soft px-0.5 text-accent-dark">{word}</mark>
      {after}
    </>
  );
}

function KnowledgeCheckCard({
  prompt,
  choices,
  explanation,
  correctAnswer,
  answered,
  given,
  onSubmit,
}: {
  prompt: string;
  choices?: string[];
  explanation: string;
  correctAnswer: string;
  answered: boolean;
  given: string;
  onSubmit: (value: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const correct = answered && given.trim().toLowerCase() === correctAnswer.trim().toLowerCase();

  return (
    <div className="card flex flex-col gap-3 border-2 border-accent/30 p-4">
      <div className="flex items-center gap-2">
        <Icon name="bulb" size={16} className="text-accent-dark" />
        <h3 className="font-display text-sm font-bold text-ink">Check your understanding</h3>
      </div>
      <p className="text-sm text-ink">{prompt}</p>

      {choices && choices.length > 0 ? (
        <div className="flex flex-col gap-2">
          {choices.map((c) => {
            const isGiven = answered && given === c;
            const isAnswerChoice = answered && c.toLowerCase() === correctAnswer.toLowerCase();
            return (
              <button
                key={c}
                disabled={answered}
                onClick={() => onSubmit(c)}
                className={`rounded-xl border px-3 py-2 text-left text-sm transition-colors ${
                  isAnswerChoice ? "border-green bg-green-soft" : isGiven ? "border-red bg-red-soft" : "border-line bg-surface"
                }`}
              >
                {c}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex gap-2">
          <input className="input flex-1" value={draft} onChange={(e) => setDraft(e.target.value)} disabled={answered} placeholder="Your answer" onKeyDown={(e) => e.key === "Enter" && onSubmit(draft)} />
          <button className="btn-primary" disabled={answered || !draft.trim()} onClick={() => onSubmit(draft)}>
            Check
          </button>
        </div>
      )}

      {answered && (
        <p className={`text-sm ${correct ? "text-green" : "text-red"}`}>
          {correct ? "Correct — " : `Not quite — the answer is "${correctAnswer}". `}
          {explanation}
        </p>
      )}
    </div>
  );
}

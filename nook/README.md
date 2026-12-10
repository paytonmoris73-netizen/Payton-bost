# Nook

**Your personal AI study nook.** A warm, cream-and-espresso learning app: an AI tutor that hints before it answers, a homework scanner with real OCR and a real math solver, flashcards with proper spaced repetition, adaptive quizzes, a study planner with Exam Mode, a mistake library, and honest progress analytics — all working together instead of as disconnected tools.

## Features

- **Visual Lessons** — type any topic and get an animated whiteboard lesson: real progressive canvas drawing (lines, shapes and equations draw themselves in, not static images) synced to a genuine elapsed-time clock, with narration, section navigation, speed control, freehand draw/annotate, and an in-lesson knowledge check. Content is honestly sourced and the source is always shown: hand-authored, fact-checked lessons for common topics (Pythagorean theorem, fractions, photosynthesis, circuits), a real derivation for any math expression via the math engine, a real extraction from notes you paste in, or — only once a server key is configured — a constrained AI path restricted to safe text primitives, never fabricated diagrams. From a finished lesson, export the notes, generate flashcards or a quiz from it, or ask the AI tutor about the section you're on. See `src/lessonEngine.ts`, `src/components/Whiteboard.tsx`, `src/pages/LessonPlayer.tsx`.
- **AI Tutor** — chat with a tutor across six teaching personalities (Simple, Visual, Step-by-Step, Socratic, Challenge, Patient) and nine modes (Explain, Hint, Step-by-step, Quiz me, Teach me, Simplify, Example, Writing help, Code help), plus slash commands (`/quiz`, `/hint`, `/write`, …). Ground a conversation in one of your notes so answers stay on-topic. Uses Claude via a server function (`api/tutor.ts`), with a real **offline tutor** fallback (`src/tutorEngine.ts`) that solves math it can parse, checks writing (`src/writingTools.ts`) and code (`src/codeTools.ts`) with real rule-based analysis, and works from your notes — and is honest when it has no source to explain something from, instead of inventing facts.
- **AI Coach** — ranked, dismissible, fully-explainable recommendations (due flashcards, weakest topic, an exam plan running out of days, an overdue assignment) computed live from your own data, shown on Home and in Progress. A **Daily Challenge** (5 questions, date-seeded so it's stable all day) sits right alongside it.
- **Universal search** — one search box (tap the icon on Home) across every conversation, note, flashcard deck, assignment and mistake, plain substring matching so every result is explainable.
- **Scan homework** — real OCR in the browser (Tesseract.js, no Nook server, no API key — it does fetch its English language model from Tesseract's own CDN on first use, then caches it) that splits a photo into individual problems, flags low-confidence reads for correction, and lets you Explain / Hint / Step-by-step / Solve / get a Similar problem / Quiz yourself on each one.
- **Math engine** — a real, from-scratch solver (`src/mathSolver.ts`) for arithmetic, linear equations and quadratics, with genuine step-by-step working (not an LLM guess). Outside that scope, it says so and hands off to the AI Tutor rather than faking a solve.
- **Notes → everything** — paste or scan notes, then generate a real extractive summary, key terms, flashcards, a fill-in-the-blank/MCQ/matching quiz, a study guide, or a mind map, all from the same local text-analysis engine (`src/textTools.ts`) — or hit **Generate everything** to build the whole package in one tap. Select any snippet of text to Explain / Simplify / Quiz / Flashcard just that selection.
- **Flashcards** — proper SM-2 spaced repetition (`src/srs.ts`, the same algorithm Anki uses), confidence grading (Again/Hard/Good/Easy), and due-date labels ("Review tomorrow", "Review next week").
- **Quizzes** — practice tests from a built-in question bank, from a flashcard deck, or generated from your notes, now including matching and multi-select questions alongside MCQ/true-false/fill-in; a dedicated adaptive mode raises or lowers difficulty question-to-question based on your streak. Every wrong answer is saved to **My Mistakes** automatically.
- **Mistake Library** — explain or re-practice anything you got wrong, straight from the mistake. Repeated misses on the same topic are clustered into a **pattern** you can one-tap practice.
- **Planner** — assignments with auto-prioritized due dates, a real daily plan built from what's actually due/weak/overdue, and **Exam Mode**: give it a date and topics and it builds a day-by-day schedule, rescheduling missed days onto what's left instead of losing them.
- **Subjects & knowledge map** — per-subject mastery from real quiz accuracy, strong/weak topics, and a tappable topic map color-coded by how you're actually doing.
- **Focus Mode** — a 25/5 Pomodoro timer with a post-session reflection that saves to Notes.
- **Progress & Profile** — streaks, XP/levels, achievements, weekly study-time chart, subject breakdown, and a generated weekly report — all computed live from your real activity, nothing hardcoded.
- **Voice** — real browser speech: read any tutor reply aloud, or dictate your question (Web Speech API, no key needed; support varies by browser).
- **Premium (simulated, test mode)** — monthly/yearly plans that unlock unlimited AI messages/scans, Exam Mode, analytics and voice. **No real payment provider is connected and no money moves.**
- **Accessibility** — light/dark/system theme, 4-step text scaling, reduce-motion, a high-contrast mode, and keyboard focus rings on every interactive element.
- Local-first: everything lives in your browser (`localStorage`); export/import a JSON backup from Settings.

### Newer systems

- **3D Learning Lab** (`/lab3d`) — real interactive Three.js scenes, not static images: geometry solids (volume/surface-area formulas on tap), a schematic solar system, and a labeled animal cell. Drag to rotate, scroll/pinch to zoom, tap a hotspot for a real fact plus an "ask the tutor more" hand-off. `src/labs3d.ts`, `src/components/Scene3D.tsx`.
- **Knowledge Universe** (`/universe`) — a real relationship explorer, not a decorative graph: pick a subject/topic and see your actual linked notes, visual lessons, open mistakes and goals for it, color-coded by real quiz-accuracy mastery.
- **Exam Simulator** (`/exam`) — build a timed or untimed practice exam from selected subjects or pasted material, take it through the existing quiz player (now with a countdown and exam-mode review recommendations), and see past exam results.
- **Live Voice Classroom** (`/voice`) — a hands-free voice tutor: listen → transcribe → reply → speak → listen again, on a loop, with tap-to-interrupt, built on the same tutor engine (server AI + offline fallback) as the text chat and the browser's native speech APIs.
- **Smart Notebook 2.0** — notes now support freehand drawing (reusing the Visual Lessons whiteboard canvas), embedded images, and recorded voice memos, alongside the existing text tools.
- **Build Anything Academy** (`/academy`) — real guided project templates across coding, science, math, writing and creative tracks, with concrete ordered checkpoints, honest feedback (real static code/writing checks where that's possible, a self-check rubric plus a real tutor review where it isn't), and persisted progress.
- **Future Knowledge Predictor** (`/predictor`) — a transparent, explainable forecast (not a black-box model) of which topics are due for review based on your own practice history, with a suggested revision pace. Always labeled as an estimate, never a guarantee.
- **Living Textbooks** — paste a whole document into Notes and it becomes a living textbook: summary, key terms, flashcards, a quiz, a visual lesson, and read-aloud, all generated from exactly what you pasted.
- **Study Packs** (`/studypacks`) — the honest version of "study rooms": Nook has no realtime server, so instead of faking live collaboration, bundle notes/flashcards/a quiz into a share code or file a friend imports on their own device.

## AI Tutor setup (optional)

The AI Tutor calls Claude from `api/tutor.ts` (a Vercel serverless function) so your API key never reaches the browser.

1. Deploy `nook/` as a Vercel project (root directory `nook`).
2. Add the environment variable `ANTHROPIC_API_KEY`. Optionally set `TUTOR_MODEL` (default `claude-opus-5-5`).

Without the key — or under plain `npm run dev`, where `/api` doesn't run — Nook uses its offline tutor (labelled "Offline tutor" in chat), which solves math it can parse, works from attached notes, and quizzes from the built-in bank, but won't invent facts it has no source for. Everything else (scanning, flashcards, planner, notes tools) works fully offline regardless.

The same `ANTHROPIC_API_KEY` also powers Visual Lessons' AI path (`api/lesson.ts`) for topics the offline lesson engine can't honestly build (no flagship match, no solvable math, no attached notes). Without a key, those topics get a clear decline instead of a fabricated lesson — everything else in Visual Lessons works fully offline.

## Tech

React 18 · TypeScript (strict) · Vite · Tailwind CSS · Zustand · Tesseract.js (OCR) · Three.js (3D Learning Lab, lazy-loaded) · Web Speech API (voice) · Anthropic SDK (server function)

## Tests

```bash
cd nook
npm run test:unit
```

Covers the spaced-repetition scheduler, math solver, text-tools generators (including matching questions), the recommendation engine, writing/code checkers, mistake-pattern detection, gamification (streaks/levels), the planner/exam-mode scheduler, backup round-trips, the visual-lesson engine (flagship lesson structure, math-derivation correctness, notes-derivation, and the honest null-fallback when nothing applies), the knowledge predictor's forecast/revision-schedule logic, and study-pack build/parse/share-code round-trips (including rejection of corrupted or foreign data).

## Run it

```bash
cd nook
npm install
npm run dev
```

Open http://localhost:5176 (best viewed at phone width).

## Build

```bash
npm run build
npm run preview
```

## What's not included

No account system or cloud sync (local-only, by design, like the other apps in this repo). No real payment processing. No live/simultaneous multi-user collaboration — Nook has no realtime backend (only stateless serverless functions for AI calls), so "Study Rooms" from the extended spec is deliberately built as async share packs (`/studypacks`) instead of faking live presence. Multi-document cross-referencing works one note/scan at a time, not across an uploaded library.

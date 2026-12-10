import { Suspense, lazy, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { useStore } from "./store";
import { BottomNav, DesktopSidebar } from "./components/BottomNav";
import { Toaster } from "./components/Toast";
import { mountRipple } from "./ripple";

import Onboarding from "./pages/Onboarding";
import Home from "./pages/Home";
import Learn from "./pages/Learn";
import TutorChat from "./pages/TutorChat";
import LessonStart from "./pages/LessonStart";
import LessonPlayer from "./pages/LessonPlayer";
import Universe from "./pages/Universe";
import ExamSimulator from "./pages/ExamSimulator";
import Predictor from "./pages/Predictor";
import Academy from "./pages/Academy";
import AcademyProject from "./pages/AcademyProject";
import StudyPacks from "./pages/StudyPacks";
import VoiceClassroom from "./pages/VoiceClassroom";
// Lazy-loaded: pulls in three.js, which is large and only needed on this one route.
const Lab3D = lazy(() => import("./pages/Lab3D"));
import Scan from "./pages/Scan";
import ScanResult from "./pages/ScanResult";
import Planner from "./pages/Planner";
import Profile from "./pages/Profile";
import Notes from "./pages/Notes";
import NoteEditor from "./pages/NoteEditor";
import Flashcards from "./pages/Flashcards";
import DeckStudy from "./pages/DeckStudy";
import Quizzes from "./pages/Quizzes";
import QuizPlay from "./pages/QuizPlay";
import Subjects from "./pages/Subjects";
import SubjectDashboard from "./pages/SubjectDashboard";
import Mistakes from "./pages/Mistakes";
import Focus from "./pages/Focus";
import Progress from "./pages/Progress";
import Settings from "./pages/Settings";
import Premium from "./pages/Premium";

function useThemeEffects() {
  const theme = useStore((s) => s.theme);
  const textScale = useStore((s) => s.textScale);
  const reduceMotion = useStore((s) => s.reduceMotion);
  const highContrast = useStore((s) => s.highContrast);

  useEffect(() => {
    const root = document.documentElement;
    const apply = (dark: boolean) => root.classList.toggle("dark", dark);
    if (theme === "system") {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      apply(mq.matches);
      const onChange = (e: MediaQueryListEvent) => apply(e.matches);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    }
    apply(theme === "dark");
  }, [theme]);

  useEffect(() => {
    const scale = { sm: 0.925, md: 1, lg: 1.1, xl: 1.22 }[textScale];
    document.documentElement.style.setProperty("--text-scale", String(scale));
  }, [textScale]);

  useEffect(() => {
    document.documentElement.classList.toggle("reduce-motion", reduceMotion);
  }, [reduceMotion]);

  useEffect(() => {
    document.documentElement.classList.toggle("high-contrast", highContrast);
  }, [highContrast]);

  useEffect(() => mountRipple(), []);
}

function Shell() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-lg items-start md:max-w-none">
      <DesktopSidebar />
      <main className="min-h-dvh w-full pb-24 md:mx-auto md:max-w-3xl md:pb-6">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}

export default function App() {
  useThemeEffects();
  const onboarded = useStore((s) => s.onboarded);

  return (
    <BrowserRouter>
      <Toaster />
      {!onboarded ? (
        <Onboarding />
      ) : (
        <Routes>
          <Route element={<Shell />}>
            <Route path="/" element={<Home />} />
            <Route path="/learn" element={<Learn />} />
            <Route path="/learn/lessons" element={<LessonStart />} />
            <Route path="/learn/lessons/:id" element={<LessonPlayer />} />
            <Route path="/learn/:conversationId" element={<TutorChat />} />
            <Route path="/scan" element={<Scan />} />
            <Route path="/scan/result" element={<ScanResult />} />
            <Route path="/planner" element={<Planner />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/notes" element={<Notes />} />
            <Route path="/notes/:id" element={<NoteEditor />} />
            <Route path="/flashcards" element={<Flashcards />} />
            <Route path="/flashcards/:deckId" element={<DeckStudy />} />
            <Route path="/quizzes" element={<Quizzes />} />
            <Route path="/quizzes/play" element={<QuizPlay />} />
            <Route path="/exam" element={<ExamSimulator />} />
            <Route path="/predictor" element={<Predictor />} />
            <Route path="/academy" element={<Academy />} />
            <Route path="/academy/:projectId" element={<AcademyProject />} />
            <Route path="/studypacks" element={<StudyPacks />} />
            <Route path="/voice" element={<VoiceClassroom />} />
            <Route
              path="/lab3d"
              element={
                <Suspense fallback={<div className="grid h-64 place-items-center text-sm text-ink-soft">Loading 3D lab…</div>}>
                  <Lab3D />
                </Suspense>
              }
            />
            <Route path="/subjects" element={<Subjects />} />
            <Route path="/subjects/:id" element={<SubjectDashboard />} />
            <Route path="/universe" element={<Universe />} />
            <Route path="/mistakes" element={<Mistakes />} />
            <Route path="/focus" element={<Focus />} />
            <Route path="/progress" element={<Progress />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/premium" element={<Premium />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      )}
    </BrowserRouter>
  );
}

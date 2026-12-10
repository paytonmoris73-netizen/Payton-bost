import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore, useAllSubjects } from "../store";
import { greeting, fmtDue, startOfDay } from "../lib";
import { Icon, type IconName } from "../components/Icon";
import { ProgressRing } from "../components/ProgressRing";
import { subjectEmoji, subjectName } from "../data";
import { currentStreak, todayMinutes, topicMasteries, weakestTopic } from "../selectors";
import { buildDailyPlan, dueFlashcards } from "../planner";
import { EmptyState } from "../components/EmptyState";
import { RecommendationCard } from "../components/Recommendations";
import { SearchSheet } from "../components/SearchSheet";
import { pickDailyChallenge, DAILY_CHALLENGE_TOPIC } from "../challenge";

export default function Home() {
  const nav = useNavigate();
  const name = useStore((s) => s.name);
  const subjects = useAllSubjects();
  const assignments = useStore((s) => s.assignments);
  const flashcards = useStore((s) => s.flashcards);
  const sessions = useStore((s) => s.studySessions);
  const quizResults = useStore((s) => s.quizResults);
  const dailyGoal = useStore((s) => s.dailyGoalMinutes);
  const lastContinue = useStore((s) => s.lastContinue);
  const conversations = useStore((s) => s.conversations);
  const examPlans = useStore((s) => s.examPlans);
  const mySubjects = useStore((s) => s.mySubjects);
  const [searchOpen, setSearchOpen] = useState(false);

  const todayKey = new Date().toISOString().slice(0, 10);
  const challengeQuestions = useMemo(() => pickDailyChallenge(mySubjects, todayKey), [mySubjects, todayKey]);
  const todayChallengeResult = quizResults.find((r) => r.topic === DAILY_CHALLENGE_TOPIC && startOfDay(r.at) === startOfDay(Date.now()));

  const minutesToday = todayMinutes(sessions);
  const streak = currentStreak(sessions);
  const masteries = topicMasteries(quizResults);
  const weakest = weakestTopic(masteries);
  const due = dueFlashcards(flashcards);

  const plan = buildDailyPlan({
    assignments,
    dueCards: due,
    weakest: weakest ? { subject: subjectName(weakest.subjectId, subjects), topic: weakest.topic } : null,
  });

  const upcomingAssignments = [...assignments].filter((a) => a.completion < 100).sort((a, b) => a.dueAt - b.dueAt).slice(0, 3);
  const nextExam = [...examPlans].sort((a, b) => a.examDate - b.examDate).find((e) => e.examDate > Date.now());
  const continueConvo = lastContinue?.conversationId ? conversations.find((c) => c.id === lastContinue.conversationId) : null;

  return (
    <div className="flex flex-col gap-5 px-4 pb-6 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">
            {greeting()}, {name || "there"}! 👋
          </h1>
          <p className="text-sm text-ink-soft">Ready to learn something today?</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="icon-btn" onClick={() => setSearchOpen(true)} aria-label="Search">
            <Icon name="search" size={17} />
          </button>
          <Link to="/profile" className="flex items-center gap-1.5 rounded-full bg-amber-soft px-3 py-1.5 text-xs font-bold text-amber">
            <Icon name="flame" size={16} /> {streak}
          </Link>
        </div>
      </div>

      <SearchSheet open={searchOpen} onClose={() => setSearchOpen(false)} />

      <div className="card flex items-center gap-4 p-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gold-soft text-xl">
          <Icon name="stars" size={22} className="text-gold" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display font-bold text-ink">Daily Challenge</p>
          <p className="text-xs text-ink-soft">
            {todayChallengeResult
              ? `${todayChallengeResult.attempts.filter((a) => a.correct).length}/${todayChallengeResult.attempts.length} correct today`
              : "5 quick questions, picked for you"}
          </p>
        </div>
        {todayChallengeResult ? (
          <Icon name="check" size={18} className="shrink-0 text-green" />
        ) : (
          <button
            className="btn-sm btn-primary shrink-0"
            onClick={() => nav("/quizzes/play", { state: { questions: challengeQuestions, topic: DAILY_CHALLENGE_TOPIC, subjectId: null } })}
          >
            Start
          </button>
        )}
      </div>

      {nextExam && (
        <div className="card flex items-center gap-3 border-accent/40 bg-accent-soft/50 px-4 py-3">
          <Icon name="target" size={20} className="shrink-0 text-accent-dark" />
          <p className="text-sm font-medium text-ink">
            Your {subjectName(nextExam.subjectId, subjects)} exam "{nextExam.examName}" is {fmtDue(nextExam.examDate).toLowerCase()}.
          </p>
          <Link to="/planner" className="ml-auto shrink-0 text-xs font-bold text-accent-dark">
            View plan
          </Link>
        </div>
      )}

      <div className="card flex items-center gap-4 p-4">
        <ProgressRing value={Math.min(100, (minutesToday / Math.max(1, dailyGoal)) * 100)} label={`${minutesToday}m`} sublabel={`/ ${dailyGoal}m`} />
        <div>
          <h2 className="font-display text-base font-bold text-ink">Today's goal</h2>
          <p className="text-sm text-ink-soft">
            {minutesToday >= dailyGoal ? "Goal complete — nice work!" : `${Math.max(0, dailyGoal - minutesToday)} minutes to go.`}
          </p>
        </div>
      </div>

      {continueConvo && (
        <Link to={`/learn/${continueConvo.id}`} className="card press flex items-center gap-4 p-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-accent-soft text-xl">{subjectEmoji(continueConvo.subjectId, subjects)}</span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-wide text-ink-faint">Continue learning</p>
            <p className="truncate font-display font-bold text-ink">{continueConvo.title}</p>
          </div>
          <Icon name="chevron-right" className="text-ink-faint" />
        </Link>
      )}

      <div>
        <h2 className="mb-2 font-display text-base font-bold text-ink">Today's plan</h2>
        {plan.length === 0 ? (
          <EmptyState icon="target" title="Nothing scheduled" body="Add an assignment or ask the tutor a question to get your first plan." />
        ) : (
          <div className="card divide-y divide-line">
            {plan.map((item) => (
              <div key={item.id} className="flex items-center gap-3 px-4 py-3">
                <Icon name={item.kind === "review" ? "cards" : item.kind === "weak-topic" ? "bolt" : "note"} size={18} className="shrink-0 text-accent-dark" />
                <span className="flex-1 text-sm font-medium text-ink">{item.label}</span>
                <span className="pill">{item.minutes}m</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <RecommendationCard />

      {upcomingAssignments.length > 0 && (
        <div>
          <h2 className="mb-2 font-display text-base font-bold text-ink">Upcoming</h2>
          <div className="card divide-y divide-line">
            {upcomingAssignments.map((a) => (
              <div key={a.id} className="flex items-center gap-3 px-4 py-3">
                <span className={`h-2 w-2 shrink-0 rounded-full ${Date.now() > a.dueAt - 86_400_000 ? "bg-red" : Date.now() > a.dueAt - 3 * 86_400_000 ? "bg-amber" : "bg-green"}`} />
                <span className="flex-1 truncate text-sm font-medium text-ink">{a.title}</span>
                <span className="text-xs font-semibold text-ink-faint">{fmtDue(a.dueAt)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-4">
        <h2 className="font-display text-base font-bold text-ink">Everything you can do</h2>
        {FEATURE_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-faint">{group.label}</p>
            <div className="grid grid-cols-3 gap-2.5">
              {group.items.map((item) => (
                <button key={item.to} onClick={() => nav(item.to)} className="card press flex flex-col items-center gap-1.5 py-4 text-center">
                  <Icon name={item.icon} size={20} className="text-accent-dark" />
                  <span className="text-xs font-semibold leading-tight text-ink">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const FEATURE_GROUPS: { label: string; items: { to: string; icon: IconName; label: string }[] }[] = [
  {
    label: "Learn",
    items: [
      { to: "/learn", icon: "sparkle", label: "AI Tutor" },
      { to: "/learn/lessons", icon: "map", label: "Visual Lessons" },
      { to: "/scan", icon: "scan-line", label: "Scan homework" },
      { to: "/notes", icon: "note", label: "Notebook" },
    ],
  },
  {
    label: "Practice",
    items: [
      { to: "/flashcards", icon: "cards", label: "Flashcards" },
      { to: "/quizzes", icon: "quiz", label: "Quizzes" },
      { to: "/mistakes", icon: "mistake", label: "My Mistakes" },
      { to: "/focus", icon: "clock", label: "Focus Mode" },
    ],
  },
  {
    label: "Plan & grow",
    items: [
      { to: "/planner", icon: "calendar", label: "Planner" },
      { to: "/subjects", icon: "graph", label: "Knowledge Map" },
      { to: "/progress", icon: "trophy", label: "Progress" },
      { to: "/premium", icon: "crown", label: "Premium" },
    ],
  },
  {
    label: "New",
    items: [
      { to: "/lab3d", icon: "layers", label: "3D Learning Lab" },
      { to: "/universe", icon: "stars", label: "Knowledge Universe" },
      { to: "/exam", icon: "target", label: "Exam Simulator" },
      { to: "/voice", icon: "mic", label: "Voice Classroom" },
      { to: "/academy", icon: "zap", label: "Build Academy" },
      { to: "/predictor", icon: "refresh", label: "Knowledge Predictor" },
      { to: "/studypacks", icon: "upload", label: "Study Packs" },
    ],
  },
];

import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useStore, useAllSubjects } from "../store";
import { Icon } from "../components/Icon";
import { ACHIEVEMENTS } from "../gamify";
import { currentStreak, levelInfo, strongestTopic, topicMasteries, weakestTopic } from "../selectors";
import { subjectName } from "../data";
import { isPremium } from "../premium";
import { notify } from "../components/Toast";

export default function Profile() {
  const name = useStore((s) => s.name);
  const grade = useStore((s) => s.grade);
  const sessions = useStore((s) => s.studySessions);
  const quizResults = useStore((s) => s.quizResults);
  const xp = useStore((s) => s.xp);
  const unlocked = useStore((s) => s.unlockedAchievements);
  const subscription = useStore((s) => s.subscription);
  const subjects = useAllSubjects();
  const notes = useStore((s) => s.notes);
  const flashcards = useStore((s) => s.flashcards);

  const streak = currentStreak(sessions);
  const level = levelInfo(xp);
  const masteries = topicMasteries(quizResults);
  const strongest = strongestTopic(masteries);
  const weakest = weakestTopic(masteries);
  const premium = isPremium(subscription);
  const totalQuestions = quizResults.reduce((s, r) => s + r.attempts.length, 0);
  const unlockAchievement = useStore((s) => s.unlockAchievement);

  const stats = {
    quizzesCompleted: quizResults.length,
    questionsAnswered: totalQuestions,
    cardsReviewed: flashcards.filter((c) => c.reps > 0).length,
    streak,
    topicsMastered: masteries.filter((m) => m.total >= 3 && m.correct / m.total >= 0.8).length,
    focusMinutes: sessions.filter((s) => s.kind === "focus").reduce((s, x) => s + x.minutes, 0),
    notesCreated: notes.length,
  };

  useEffect(() => {
    for (const a of ACHIEVEMENTS) {
      if (!unlocked.includes(a.id) && a.check(stats)) {
        unlockAchievement(a.id);
        notify(`Achievement unlocked: ${a.name} ${a.icon}`, "success");
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats.quizzesCompleted, stats.questionsAnswered, stats.cardsReviewed, stats.streak, stats.topicsMastered, stats.focusMinutes, stats.notesCreated]);

  return (
    <div className="flex flex-col gap-5 px-4 pb-6 pt-6">
      <div className="flex items-center gap-4">
        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-accent-soft font-display text-2xl font-bold text-accent-dark">
          {name.charAt(0).toUpperCase() || "N"}
        </span>
        <div>
          <h1 className="font-display text-xl font-bold text-ink">{name || "Learner"}</h1>
          <p className="text-sm text-ink-soft">{grade}</p>
        </div>
        {premium && <span className="badge-gold ml-auto"><Icon name="crown" size={12} /> Premium</span>}
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <StatTile icon="flame" value={String(streak)} label="Day streak" color="text-amber" />
        <StatTile icon="stars" value={`Lv.${level.level}`} label={`${level.into}/${level.need} XP`} color="text-accent-dark" />
        <StatTile icon="trophy" value={String(unlocked.length)} label="Achievements" color="text-gold" />
      </div>

      <div className="card p-4">
        <h2 className="mb-3 font-display font-bold text-ink">Learning profile</h2>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <ProfileRow label="Strongest subject" value={strongest ? `${subjectName(strongest.subjectId, subjects)}` : "Keep practicing!"} />
          <ProfileRow label="Needs attention" value={weakest ? `${weakest.topic}` : "Nothing flagged"} />
          <ProfileRow label="Current level" value={`Level ${level.level}`} />
          <ProfileRow label="Recent streak" value={`${streak} days`} />
        </div>
      </div>

      <div>
        <h2 className="mb-2 font-display text-base font-bold text-ink">Achievements</h2>
        <div className="grid grid-cols-4 gap-2.5">
          {ACHIEVEMENTS.map((a) => {
            const isUnlocked = unlocked.includes(a.id) || a.check(stats);
            return (
              <div key={a.id} className={`card flex flex-col items-center gap-1 p-3 text-center ${isUnlocked ? "" : "opacity-35"}`} title={a.description}>
                <span className="text-xl">{a.icon}</span>
                <span className="text-[10px] font-semibold text-ink">{a.name}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card divide-y divide-line">
        <NavRow to="/progress" icon="graph" label="Progress & analytics" />
        <NavRow to="/subjects" icon="map" label="Subjects & knowledge map" />
        <NavRow to="/mistakes" icon="mistake" label="My mistakes" />
        <NavRow to="/premium" icon="crown" label={premium ? "Manage Premium" : "Go Premium"} />
        <NavRow to="/settings" icon="settings" label="Settings" />
      </div>
    </div>
  );
}

function StatTile({ icon, value, label, color }: { icon: Parameters<typeof Icon>[0]["name"]; value: string; label: string; color: string }) {
  return (
    <div className="card flex flex-col items-center gap-1 py-3.5">
      <Icon name={icon} size={18} className={color} />
      <span className="font-display text-base font-bold text-ink">{value}</span>
      <span className="text-[10px] text-ink-faint">{label}</span>
    </div>
  );
}

function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">{label}</p>
      <p className="font-semibold text-ink">{value}</p>
    </div>
  );
}

function NavRow({ to, icon, label }: { to: string; icon: Parameters<typeof Icon>[0]["name"]; label: string }) {
  return (
    <Link to={to} className="flex items-center gap-3 px-4 py-3.5">
      <Icon name={icon} size={18} className="text-accent-dark" />
      <span className="flex-1 text-sm font-semibold text-ink">{label}</span>
      <Icon name="chevron-right" size={16} className="text-ink-faint" />
    </Link>
  );
}

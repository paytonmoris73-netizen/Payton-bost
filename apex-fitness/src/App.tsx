import { useEffect, useState } from "react";
import { useToday } from "./lib";
import Icon from "./components/Icon";
import Modal from "./components/Modal";
import { ACHIEVEMENTS, isUnlocked, levelInfo, totalXp } from "./gamify";
import { themeById } from "./themes";
import { useAchCtx } from "./pages/Rewards";
import BottomNav from "./components/BottomNav";
import Coach from "./pages/Coach";
import Community from "./pages/Community";
import Confetti from "./components/Confetti";
import Home from "./pages/Home";
import Nutrition from "./pages/Nutrition";
import Profile from "./pages/Profile";
import Session from "./pages/Session";
import Welcome from "./pages/Welcome";
import Workouts from "./pages/Workouts";
import { useApp, useNav } from "./store";

export default function App() {
  const onboarded = useApp((s) => s.onboarded);
  const tab = useNav((s) => s.tab);
  const section = useNav((s) => s.section);
  const detailId = useNav((s) => s.detailId);
  const sessionId = useNav((s) => s.sessionId);

  // Simulated billing: charge renewals that came due, and end canceled plans at period end.
  const today = useToday();
  const renewsOn = useApp((s) => s.subscription?.renewsOn);
  const renewIfDue = useApp((s) => s.renewIfDue);
  useEffect(() => {
    if (renewsOn && today >= renewsOn) renewIfDue(today);
  }, [today, renewsOn, renewIfDue]);

  // Each new screen starts at the top instead of keeping the previous screen's scroll.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab, section, detailId]);

  // Appearance: theme colours, text size and motion preferences.
  const theme = useApp((s) => s.theme);
  const textScale = useApp((s) => s.textScale);
  const reduceMotion = useApp((s) => s.reduceMotion);
  useEffect(() => {
    const t = themeById(theme);
    const r = document.documentElement;
    r.style.setProperty("--luna", t.luna);
    r.style.setProperty("--luna-light", t.light);
    r.style.setProperty("--luna-dark", t.dark);
    r.style.fontSize = textScale === "xl" ? "125%" : textScale === "large" ? "112.5%" : "";
    r.classList.toggle("reduce-motion", reduceMotion);
  }, [theme, textScale, reduceMotion]);

  if (!onboarded) {
    return (
      <div className="mx-auto min-h-dvh max-w-[430px]">
        <Welcome />
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-dvh max-w-[430px] pb-[calc(env(safe-area-inset-bottom)+6.5rem)]">
      {/* While a workout is running, the page underneath is hidden from screen readers. */}
      <div aria-hidden={sessionId ? true : undefined}>
        {tab === "home" && <Home />}
        {tab === "workouts" && <Workouts />}
        {tab === "nutrition" && <Nutrition />}
        {tab === "community" && <Community />}
        {tab === "coach" && <Coach />}
        {tab === "profile" && <Profile />}
        <BottomNav />
      </div>
      {sessionId && <Session key={sessionId} />}
      {!sessionId && <AchievementReveal />}
    </div>
  );
}

/** Celebrates level-ups and badges the moment they happen. Progress made before this existed is marked seen silently. */
function AchievementReveal() {
  const ctx = useAchCtx();
  const seen = useApp((s) => s.seenAchievements);
  const mark = useApp((s) => s.markAchievementsSeen);
  const lastLevel = useApp((s) => s.lastLevelSeen);
  const setLastLevel = useApp((s) => s.setLastLevelSeen);
  const logs = useApp((s) => s.logs);
  const bonusXp = useApp((s) => s.bonusXp);
  const [first] = useState(() => seen.length === 0);
  const lv = levelInfo(totalXp(logs, bonusXp));
  const fresh = ACHIEVEMENTS.filter((a) => isUnlocked(a, ctx) && !seen.includes(a.id));
  const silent = first && fresh.length > 1;

  useEffect(() => {
    if (silent) mark(fresh.map((a) => a.id));
  }, [silent, fresh, mark]);
  // First run of the level tracker: record where the user already is instead of celebrating it.
  useEffect(() => {
    if (lastLevel === 0 || lv.level < lastLevel) setLastLevel(lv.level);
  }, [lastLevel, lv.level, setLastLevel]);

  if (lastLevel > 0 && lv.level > lastLevel) {
    return (
      <Modal title="Level up" onClose={() => setLastLevel(lv.level)}>
        <Confetti />
        <div className="animate-pop flex flex-col items-center gap-3 py-4 text-center">
          <span className="display flex h-20 w-20 items-center justify-center rounded-full bg-luna text-[38px] text-black">{lv.level}</span>
          <h4 className="display text-[30px]">{lv.title}</h4>
          <p className="text-sm text-white/55">You reached level {lv.level}. New themes may be unlocked in Rewards.</p>
          <button onClick={() => setLastLevel(lv.level)} className="btn-primary mt-3 w-full">
            Continue
          </button>
        </div>
      </Modal>
    );
  }
  if (fresh.length === 0 || silent) return null;
  const a = fresh[0];
  return (
    <Modal title="Badge unlocked" onClose={() => mark([a.id])}>
      <Confetti pieces={18} />
      <div className="animate-pop flex flex-col items-center gap-3 py-4 text-center">
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-luna text-black">
          <Icon name={a.icon} size={34} />
        </span>
        <h4 className="display text-[30px]">{a.name}</h4>
        <p className="text-sm text-white/55">{a.desc}</p>
        <button onClick={() => mark([a.id])} className="btn-primary mt-3 w-full">
          Continue
        </button>
      </div>
    </Modal>
  );
}

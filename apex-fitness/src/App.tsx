import { useEffect, useState } from "react";
import { useToday } from "./lib";
import Icon from "./components/Icon";
import Modal from "./components/Modal";
import { ACHIEVEMENTS, isUnlocked } from "./gamify";
import { themeById } from "./themes";
import { useAchCtx } from "./pages/Rewards";
import BottomNav from "./components/BottomNav";
import Coach from "./pages/Coach";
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
        {tab === "coach" && <Coach />}
        {tab === "profile" && <Profile />}
        <BottomNav />
      </div>
      {sessionId && <Session key={sessionId} />}
      {!sessionId && <AchievementReveal />}
    </div>
  );
}

/** Celebrates badges the moment they unlock. Existing progress is marked seen silently on first run. */
function AchievementReveal() {
  const ctx = useAchCtx();
  const seen = useApp((s) => s.seenAchievements);
  const mark = useApp((s) => s.markAchievementsSeen);
  const [first] = useState(() => seen.length === 0);
  const fresh = ACHIEVEMENTS.filter((a) => isUnlocked(a, ctx) && !seen.includes(a.id));
  // On the first run after this feature shipped, don't replay old progress as new.
  useEffect(() => {
    if (first && fresh.length > 1) mark(fresh.map((a) => a.id));
  }, [first, fresh, mark]);
  if (fresh.length === 0 || (first && fresh.length > 1)) return null;
  const a = fresh[0];
  return (
    <Modal title="Badge unlocked" onClose={() => mark([a.id])}>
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

import { Component, Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useToday } from "./lib";
import Icon from "./components/Icon";
import Modal from "./components/Modal";
import { ACHIEVEMENTS, isUnlocked, levelInfo, totalXp } from "./gamify";
import { themeById } from "./themes";
import { useAchCtx } from "./pages/Rewards";
import BottomNav from "./components/BottomNav";
import { ConfirmHost, Toasts } from "./components/Overlays";
import ScreenSkeleton from "./components/Skeleton";
import Confetti from "./components/Confetti";
import Home from "./pages/Home";
import Nutrition from "./pages/Nutrition";
import Welcome from "./pages/Welcome";
import Workouts from "./pages/Workouts";
import { Coach, Community, Profile, Session, preloadIdle } from "./lazy";
import { useApp, useNav } from "./store";
import { setMotionPref } from "./perf";

/** If a lazily-loaded screen can't be fetched (offline, flaky network) show a retry instead of a blank page. */
class ChunkBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="pt-safe px-6 text-center" role="alert">
        <p className="mt-24 text-white/70">This screen couldn't load. Check your connection and try again.</p>
        <button className="btn-primary mt-6" onClick={() => this.setState({ failed: false })}>
          Try again
        </button>
      </div>
    );
  }
}

/** Remembers each screen's scroll offset and restores it when you come back (tab, section or detail). */
function useScrollMemory(key: string) {
  const pos = useRef(new Map<string, number>());
  const current = useRef(key);
  // Render happens before the DOM swaps, so window.scrollY still belongs to the screen we're leaving.
  if (current.current !== key) pos.current.set(current.current, window.scrollY);
  useLayoutEffect(() => {
    if (current.current === key) return;
    current.current = key;
    const y = pos.current.get(key) ?? 0;
    window.scrollTo(0, y);
    // Content that was still streaming in (lazy chunk) may not be tall enough yet: retry once next frame.
    if (y && Math.abs(window.scrollY - y) > 2) requestAnimationFrame(() => window.scrollTo(0, y));
  }, [key]);
}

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

  // `inert` (React 18 has no typed prop): keeps keyboard focus out of the page while a workout is open.
  const bg = useRef<HTMLDivElement>(null);
  useEffect(() => {
    bg.current?.toggleAttribute("inert", !!sessionId);
  }, [sessionId, onboarded]);

  useScrollMemory(`${tab}|${tab === "profile" ? section : ""}|${detailId ?? ""}`);
  useEffect(() => {
    if (onboarded) preloadIdle();
  }, [onboarded]);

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
    // One source of truth: the Settings switch drives the same engine as the OS preference.
    setMotionPref(reduceMotion ? "reduce" : "auto");
  }, [theme, textScale, reduceMotion]);

  if (!onboarded) {
    return (
      <div className="mx-auto min-h-dvh max-w-[430px]">
        <Welcome />
        <Toasts />
      </div>
    );
  }

  return (
    <div className="min-h-dvh lg:pl-[var(--rail-w)]">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div className="mx-auto min-h-dvh max-w-[var(--shell-w)] pb-[calc(env(safe-area-inset-bottom)+6.5rem)] lg:pb-16">
        {/* While a workout is running, the page underneath is hidden from screen readers. */}
        <div ref={bg} aria-hidden={sessionId ? true : undefined}>
          <main id="main" tabIndex={-1} className="outline-none">
            <ChunkBoundary>
              <Suspense fallback={<ScreenSkeleton />}>
                {tab === "home" && <Home />}
                {tab === "workouts" && <Workouts />}
                {tab === "nutrition" && <Nutrition />}
                {tab === "community" && <Community />}
                {tab === "coach" && <Coach />}
                {tab === "profile" && <Profile />}
              </Suspense>
            </ChunkBoundary>
          </main>
          <BottomNav />
        </div>
        {sessionId && (
          <ChunkBoundary>
            <Suspense fallback={<div className="fixed inset-0 z-[60] bg-[#0a090d]" />}>
              <Session key={sessionId} />
            </Suspense>
          </ChunkBoundary>
        )}
      </div>
      {!sessionId && <AchievementReveal />}
      <ConfirmHost />
      <Toasts />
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

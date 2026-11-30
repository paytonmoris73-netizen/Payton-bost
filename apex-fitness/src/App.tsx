import { Component, Suspense, useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { useToday } from "./lib";
import BottomNav from "./components/BottomNav";
import { ConfirmHost, Toasts } from "./components/Overlays";
import ScreenSkeleton from "./components/Skeleton";
import Home from "./pages/Home";
import Nutrition from "./pages/Nutrition";
import Welcome from "./pages/Welcome";
import Workouts from "./pages/Workouts";
import { Coach, Profile, Session, preloadIdle } from "./lazy";
import { useApp, useNav } from "./store";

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
      <ConfirmHost />
      <Toasts />
    </div>
  );
}

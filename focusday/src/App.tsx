import { useCallback, useEffect, useRef, useState } from "react";
import type { Plan, PlanRequest } from "../shared/types";
import { ApiError, forgotPassword, getMe, getState, logout, putState, requestPlan, type Me } from "./api";
import {
  clearLocal,
  currentStreak,
  loadDays,
  loadPlan,
  markDayActive,
  saveDays,
  savePlan,
  todayStr,
} from "./storage";
import AuthScreen from "./components/AuthScreen";
import Landing from "./components/Landing";
import ResetScreen from "./components/ResetScreen";
import VerifyScreen from "./components/VerifyScreen";
import VerifyPrompt from "./components/VerifyPrompt";
import ReminderSettings from "./components/ReminderSettings";
import UnsubscribeScreen from "./components/UnsubscribeScreen";
import DataControls from "./components/DataControls";
import LegalPage from "./legal/LegalPage";
import AccountBar from "./components/AccountBar";
import Paywall from "./components/Paywall";
import BrainDump from "./components/BrainDump";
import PlanView from "./components/PlanView";
import FocusMode from "./components/FocusMode";

// Read the emailed reset token once, at load, and remove it from the address bar right away so it
// doesn't linger in history or leak via the Referer header. (Module scope: safe under StrictMode.)
const INITIAL_RESET_TOKEN = new URLSearchParams(window.location.search).get("reset");
const INITIAL_VERIFY_TOKEN = new URLSearchParams(window.location.search).get("verify");
const INITIAL_UNSUB_TOKEN = new URLSearchParams(window.location.search).get("unsubscribe");
const LEGAL_PATH = window.location.pathname.replace(/\/+$/, "");
const LEGAL_KIND = LEGAL_PATH === "/privacy" ? "privacy" : LEGAL_PATH === "/terms" ? "terms" : null;
const NUDGE_KEY = "focusday.reminderNudgeDismissed";
if (INITIAL_RESET_TOKEN || INITIAL_VERIFY_TOKEN || INITIAL_UNSUB_TOKEN) window.history.replaceState({}, "", window.location.pathname);

const RESET_KEY = "focusday.resetAt";
const getResetAt = () => Number(localStorage.getItem(RESET_KEY)) || 0;

export default function App() {
  const [me, setMe] = useState<Me | null>(null);
  const [plan, setPlan] = useState<Plan | null>(() => loadPlan());
  const [focusId, setFocusId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paywall, setPaywall] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [streak, setStreak] = useState(() => currentStreak());
  const [synced, setSynced] = useState(false);
  const [resetToken, setResetToken] = useState<string | null>(INITIAL_RESET_TOKEN);
  const [verifyToken, setVerifyToken] = useState<string | null>(INITIAL_VERIFY_TOKEN);
  const [showAuth, setShowAuth] = useState(false);
  const [unsubToken, setUnsubToken] = useState<string | null>(INITIAL_UNSUB_TOKEN);
  const [goodbye, setGoodbye] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [nudgeDismissed, setNudgeDismissed] = useState(() => localStorage.getItem(NUDGE_KEY) === "1");
  const [authMode, setAuthMode] = useState<"signup" | "login" | "forgot">("signup");
  const signedIn = Boolean(me?.user);
  const needsVerify = Boolean(me?.user && me.verificationRequired && !me.user.verified);

  useEffect(() => savePlan(plan), [plan]);

  // Every user edit goes through here so the newest copy can win when syncing across devices.
  const edit = useCallback((fn: (p: Plan | null) => Plan | null) => {
    setPlan((p) => {
      const next = fn(p);
      return next ? { ...next, updatedAt: Date.now() } : next;
    });
  }, []);

  const refreshMe = useCallback(async () => {
    try {
      const m = await getMe();
      setMe(m);
      return m;
    } catch {
      setMe((prev) => prev ?? { user: null, demo: false, billing: { enabled: false, price: null } });
      return null;
    }
  }, []);

  /** Pull the server copy and keep whichever plan was edited most recently. */
  const pull = useCallback(async () => {
    try {
      const remote = await getState();
      saveDays([...loadDays(), ...remote.days]);
      setStreak(currentStreak());
      const remoteReset = remote.resetAt ?? 0;
      if (remoteReset > getResetAt()) localStorage.setItem(RESET_KEY, String(remoteReset));
      const rp = remote.plan && remote.plan.date === todayStr() ? remote.plan : null;
      setPlan((local) => {
        const resetAt = getResetAt();
        if (local && resetAt > (local.updatedAt ?? 0)) return null; // reset on another device
        if (rp && rp.updatedAt && rp.updatedAt <= resetAt) return local;
        if (rp && (!local || (rp.updatedAt ?? 0) > (local.updatedAt ?? 0))) return rp;
        return local;
      });
    } catch {
      /* offline or server hiccup: keep working locally */
    }
    setSynced(true);
  }, []);

  // Initial load; also handle the return from Stripe Checkout (?upgraded=1).
  useEffect(() => {
    const returning = new URLSearchParams(window.location.search).has("upgraded");
    if (returning) window.history.replaceState({}, "", window.location.pathname);
    (async () => {
      let m = await refreshMe();
      if (returning && m?.user && !m.user.pro) {
        // The webhook can land a moment after the redirect: poll briefly.
        setNotice("Confirming your upgrade…");
        for (let i = 0; i < 8 && m?.user && !m.user.pro; i++) {
          await new Promise((r) => setTimeout(r, 1500));
          m = await refreshMe();
        }
        setNotice(m?.user?.pro ? "Welcome to Pro! 🎉" : "Payment received — Pro will switch on in a moment. Refresh if it doesn't.");
        setPaywall(null);
      }
      if (m?.user) await pull();
    })();
  }, [refreshMe, pull]);

  // Re-sync when returning to the tab (e.g. switching from phone to laptop).
  useEffect(() => {
    if (!signedIn) return;
    const onVisible = () => document.visibilityState === "visible" && pull();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [signedIn, pull]);

  // While waiting for the user to confirm their email (possibly in another tab or on their phone),
  // check back so this page unlocks by itself.
  useEffect(() => {
    if (!needsVerify) return;
    const id = window.setInterval(() => document.visibilityState === "visible" && refreshMe(), 4000);
    return () => window.clearInterval(id);
  }, [needsVerify, refreshMe]);

  // Push changes (debounced).
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!signedIn || !synced) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      putState({ plan, days: loadDays(), resetAt: getResetAt() }).catch(() => {});
    }, 800);
    return () => window.clearTimeout(timer.current);
  }, [plan, signedIn, synced]);

  function update(id: string, patch: Partial<Plan["tasks"][number]>) {
    edit((p) => p && { ...p, tasks: p.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
  }

  function complete(id: string, done: boolean) {
    update(id, { done, skipped: false });
    if (done) {
      markDayActive();
      setStreak(currentStreak());
    }
  }

  // After finishing/skipping, move to the next open task, or back to the plan.
  function advance(fromId: string) {
    if (!plan) return;
    const from = plan.tasks.findIndex((x) => x.id === fromId);
    const open = plan.tasks.filter((t) => t.id !== fromId && !t.done && !t.skipped);
    const later = open.find((t) => plan.tasks.indexOf(t) > from);
    setFocusId((later ?? open[0])?.id ?? null);
  }

  async function build(req: PlanRequest) {
    setBusy(true);
    setError(null);
    try {
      const p = await requestPlan(req);
      // The plan belongs to the user's local calendar day, not the server's (UTC) day.
      setPlan({ ...p, date: todayStr(), updatedAt: Date.now() });
      setPaywall(null);
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.verify)) await refreshMe(); // session expired / not verified yet
      else if (e instanceof ApiError && e.status === 402 && e.upgrade) setPaywall(e.message);
      else setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
      refreshMe();
    }
  }

  /** Forget everything about the current user on this device. */
  function wipeClient() {
    clearLocal();
    localStorage.removeItem(RESET_KEY);
    localStorage.removeItem(NUDGE_KEY);
    window.clearTimeout(timer.current);
    setPlan(null);
    setFocusId(null);
    setPaywall(null);
    setNotice(null);
    setStreak(0);
    setSynced(false);
    setShowAuth(false);
    setShowSettings(false);
    setNudgeDismissed(false);
  }

  async function signOut() {
    // Stop syncing first, so a pending debounced save can't fire after the session is gone.
    window.clearTimeout(timer.current);
    setSynced(false);
    await logout().catch(() => {});
    wipeClient();
    await refreshMe();
  }

  async function accountDeleted() {
    setSynced(false);
    wipeClient();
    setGoodbye("Your account and data have been deleted.");
    await refreshMe();
  }

  const focusTask = plan?.tasks.find((t) => t.id === focusId);
  const showPaywall = signedIn && !me?.user?.pro && paywall;

  const header = (
    <header className="brand">
      <span className="logo" aria-hidden="true" />
      <div>
        <h1>
          Focus<span>Day</span>
        </h1>
        <p className="muted">Turn the chaos in your head into a day you can actually finish.</p>
      </div>
    </header>
  );

  // Static legal pages are public and need no account.
  if (LEGAL_KIND) return <LegalPage kind={LEGAL_KIND} />;

  // Until we know whether this visitor is signed in, show a neutral loader (no app chrome flashing by).
  if (me === null && !resetToken && !verifyToken && !unsubToken) {
    return (
      <main className="app boot" aria-busy="true" aria-label="Loading FocusDay">
        <span className="logo pulse" aria-hidden="true" />
      </main>
    );
  }

  // Signed-out visitors land on the marketing page; "Start free" / "Sign in" open the auth form.
  if (me && !me.user && !showAuth && !resetToken && !verifyToken && !unsubToken) {
    return (
      <main className="app wide">
        <Landing
          me={me}
          notice={goodbye}
          onStart={() => {
            setAuthMode("signup");
            setShowAuth(true);
            window.scrollTo(0, 0);
          }}
          onSignIn={() => {
            setAuthMode("login");
            setShowAuth(true);
            window.scrollTo(0, 0);
          }}
        />
      </main>
    );
  }

  if (unsubToken && !resetToken && !verifyToken) {
    return (
      <main className="app">
        {header}
        <UnsubscribeScreen token={unsubToken} onDone={() => setUnsubToken(null)} />
      </main>
    );
  }

  if (verifyToken && !resetToken) {
    return (
      <main className="app">
        {header}
        <VerifyScreen
          token={verifyToken}
          canResend={signedIn}
          onDone={async () => {
            setVerifyToken(null);
            const m = await refreshMe();
            if (m?.user) await pull();
          }}
        />
      </main>
    );
  }

  if (resetToken) {
    return (
      <main className="app">
        {header}
        <ResetScreen
          token={resetToken}
          onDone={async () => {
            setResetToken(null);
            const m = await refreshMe();
            if (m?.user) await pull();
          }}
          onRequestNew={() => {
            setResetToken(null);
            if (me?.user) {
              // Already signed in: send the new link straight to their own address.
              forgotPassword(me.user.email).catch(() => {});
              setNotice(`We've sent a new reset link to ${me.user.email}.`);
            } else {
              setAuthMode("forgot");
            }
          }}
        />
      </main>
    );
  }

  return (
    <main className="app">
      {header}
      {me === null && <p className="muted center">Loading…</p>}

      {me && !me.user && (
        <>
          <button className="link" onClick={() => setShowAuth(false)}>
            ← Back
          </button>
          <AuthScreen
            key={authMode}
            initialMode={authMode}
            onDone={async () => {
              const m = await refreshMe();
              if (m?.user) await pull();
            }}
          />
        </>
      )}

      {me?.user && (
        <>
          <AccountBar me={me} onUpgrade={() => setPaywall("Get more out of FocusDay")} onLogout={signOut} onReminders={() => setShowSettings((v) => !v)} />
          {notice && (
            <p className="notice" role="status">
              {notice}
            </p>
          )}

          {showSettings && (
            <>
              <ReminderSettings me={me} onSaved={refreshMe} onClose={() => setShowSettings(false)} />
              <DataControls
                onDeleted={accountDeleted}
                beforeExport={async () => {
                  window.clearTimeout(timer.current);
                  await putState({ plan, days: loadDays(), resetAt: getResetAt() }).catch(() => {});
                }}
              />
            </>
          )}

          {showPaywall && (
            <Paywall
              message={paywall}
              enabled={me.billing.enabled}
              price={me.billing.price}
              proLimits={me.tiers?.pro}
              onClose={() => setPaywall(null)}
            />
          )}

          {needsVerify && !plan && <VerifyPrompt email={me.user.email} />}

          {!plan && !showPaywall && !needsVerify && <BrainDump busy={busy} error={error} onSubmit={build} />}

          {plan && focusTask && (
            <FocusMode
              task={focusTask}
              index={plan.tasks.indexOf(focusTask)}
              total={plan.tasks.length}
              canUpgrade={!me.user.pro && me.billing.enabled}
              onUpgrade={() => {
                setFocusId(null);
                setPaywall("You've used today's free “I'm stuck” help");
              }}
              onExit={() => setFocusId(null)}
              onDone={() => {
                complete(focusTask.id, true);
                advance(focusTask.id);
              }}
              onSkip={() => {
                update(focusTask.id, { skipped: true });
                advance(focusTask.id);
              }}
              onSteps={(steps) => update(focusTask.id, { steps })}
            />
          )}

          {plan && !focusTask && !showPaywall && !showSettings && me.mailEnabled && !me.user.reminders.configured && !nudgeDismissed && (
            <div className="card nudge" role="region" aria-label="Daily reminder">
              <p>
                <strong>Want a daily nudge?</strong> We can email you each morning so planning becomes a habit.
              </p>
              <div className="row actions">
                <button className="primary" onClick={() => setShowSettings(true)}>
                  Set a reminder
                </button>
                <button
                  onClick={() => {
                    localStorage.setItem(NUDGE_KEY, "1");
                    setNudgeDismissed(true);
                  }}
                >
                  No thanks
                </button>
              </div>
            </div>
          )}

          {plan && !focusTask && !showPaywall && (
            <PlanView
              plan={plan}
              streak={streak}
              onFocus={setFocusId}
              onToggle={(id) => complete(id, !plan.tasks.find((t) => t.id === id)!.done)}
              onReset={() => {
                if (confirm("Discard today's plan and start over?")) {
                  localStorage.setItem(RESET_KEY, String(Date.now()));
                  setPlan(null);
                  setFocusId(null);
                }
              }}
            />
          )}
        </>
      )}
      <footer className="appfoot">
        <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a>
      </footer>
    </main>
  );
}

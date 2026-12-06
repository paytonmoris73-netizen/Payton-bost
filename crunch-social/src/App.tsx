import { Component, Suspense, lazy, useEffect, type ReactNode } from "react";
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from "react-router-dom";

/** Hash routing for single-file hosting (e.g. a shared preview link); normal paths everywhere else. */
const Router = import.meta.env.VITE_HASH_ROUTER ? HashRouter : BrowserRouter;
import { Layout } from "./Layout";
import { useMe, useStore } from "./store";
import { Toaster, CardSkeletons, AskHost, reloadAt } from "./ui";

const Auth = lazy(() => import("./pages/Auth"));
const Home = lazy(() => import("./social/pages/Home"));
const Posts = lazy(() => import("./social/pages/Posts"));
const You = lazy(() => import("./social/pages/You"));
const Saved = lazy(() => import("./social/pages/You").then((m) => ({ default: m.Saved })));
const Shorts = lazy(() => import("./pages/Bites"));
const Watch = lazy(() => import("./social/pages/Videos"));
const History = lazy(() => import("./social/pages/Videos").then((m) => ({ default: m.History })));
const CommunityPage = lazy(() => import("./social/pages/Communities"));
const Create = lazy(() => import("./social/pages/Create"));
const SocialSearch = lazy(() => import("./social/pages/Search"));
const SocialProfile = lazy(() => import("./social/pages/Profile"));
const Analytics = lazy(() => import("./social/pages/Profile").then((m) => ({ default: m.Analytics })));
const Notifications = lazy(() => import("./social/pages/Misc").then((m) => ({ default: m.Notifications })));
const PostPage = lazy(() => import("./social/pages/Misc").then((m) => ({ default: m.PostPage })));
const SocialSettings = lazy(() => import("./social/pages/Misc").then((m) => ({ default: m.SocialSettings })));
const Messages = lazy(() => import("./pages/Messages"));
const Safety = lazy(() => import("./pages/Safety"));
const Moderation = lazy(() => import("./pages/AdminSafety").then((m) => ({ default: m.AdminSafety })));
const Terms = lazy(() => import("./pages/Terms"));
const Privacy = lazy(() => import("./pages/Privacy"));

/** Warm every page's code in the background after start-up, so tapping around is instant (no loading flash). */
const PRELOAD = [
  () => import("./pages/Auth"), () => import("./social/pages/Home"), () => import("./social/pages/Posts"), () => import("./social/pages/You"), () => import("./pages/Bites"), () => import("./social/pages/Videos"),
  () => import("./social/pages/Communities"), () => import("./social/pages/Create"), () => import("./social/pages/Search"), () => import("./social/pages/Profile"),
  () => import("./social/pages/Misc"), () => import("./pages/Messages"), () => import("./pages/Safety"), () => import("./pages/Terms"), () => import("./pages/Privacy"),
];
if (typeof window !== "undefined") {
  const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
  // One page per idle slot, so preloading never competes with a tap or an animation.
  const idle = (cb: () => void) => (w.requestIdleCallback ? w.requestIdleCallback(cb) : setTimeout(cb, 200));
  const next = (i: number) => { if (i < PRELOAD.length) idle(() => { PRELOAD[i]().catch(() => undefined).finally(() => setTimeout(() => next(i + 1), 120)); }); };
  setTimeout(() => next(0), 3000);
}

class Boundary extends Component<{ children: ReactNode }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) { return { err }; }
  componentDidCatch(err: Error) { console.error("[crunch] render error", err); }
  render() {
    if (!this.state.err) return this.props.children;
    return <div className="grid min-h-screen place-items-center p-6 text-center"><div><div className="text-5xl">🫠</div><h1 className="h-display mt-2 text-2xl">Something went wrong</h1><p className="mt-1 text-sm text-brown">{this.state.err.message}</p><button className="btn-primary mt-4" onClick={() => reloadAt("/")}>Back home</button></div></div>;
  }
}

function Gate({ children }: { children: ReactNode }) {
  const me = useMe(); const banned = useStore((s) => !!me && s.banned.includes(me.id)); const logOut = useStore((s) => s.logOut);
  useEffect(() => { if (banned) logOut(); }, [banned, logOut]); // a banned account is signed out immediately, even mid-session
  return me && !banned ? <>{children}</> : <Navigate to="/auth" replace />;
}
function MeRedirect() { const me = useMe(); return <Navigate to={me ? `/u/${me.id}` : "/auth"} replace />; }
function AdminGate({ children }: { children: ReactNode }) { const me = useMe(); return me?.role === "admin" ? <>{children}</> : <Navigate to="/" replace />; }

export function App() {
  return (
    <Boundary>
      <Router>
        <Suspense fallback={<div className="mx-auto max-w-7xl p-8"><CardSkeletons /></div>}>
          <Routes>
            <Route path="/auth" element={<Auth />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route element={<Gate><Layout /></Gate>}>
              <Route index element={<Home />} />
              <Route path="posts" element={<Posts />} />
              <Route path="you" element={<You />} />
              <Route path="saved" element={<Saved />} />
              {["videos", "trending", "communities"].map((t) => <Route key={t} path={t} element={<Navigate to={`/?chip=${t}`} replace />} />)}
              <Route path="subscriptions" element={<Navigate to="/?chip=subs" replace />} />
              <Route path="shorts" element={<Shorts />} />
              <Route path="watch/:id" element={<Watch />} />
              <Route path="history" element={<History />} />
              <Route path="p/:id" element={<PostPage />} />
              <Route path="c/:id" element={<CommunityPage />} />
              <Route path="create" element={<Navigate to="/create/post" replace />} />
              <Route path="create/:kind" element={<Create />} />
              <Route path="search" element={<SocialSearch />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="messages" element={<Messages />} />
              <Route path="u/:id" element={<SocialProfile />} />
              <Route path="me" element={<MeRedirect />} />
              <Route path="analytics" element={<Analytics />} />
              <Route path="settings" element={<SocialSettings />} />
              <Route path="safety" element={<Safety />} />
              <Route path="moderation" element={<AdminGate><Moderation /></AdminGate>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </Suspense>
        <Toaster />
        <AskHost />
      </Router>
    </Boundary>
  );
}

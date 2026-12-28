import { Suspense, lazy, useEffect } from "react";
import { useData } from "./data/store";
import { AppShell } from "./layout/AppShell";
import { ComposerProvider } from "./forms/Composer";
import { useRoute } from "./lib/route";
import { Today } from "./screens/Today";
import { Backdrop } from "./ui/Backdrop";
import { ErrorBoundary } from "./ui/ErrorBoundary";
import { PageSkeleton } from "./ui/Skeleton";
import { NAV } from "./lib/route";

// Screens other than Today load on demand so the first paint stays small.
const lazyScreen = <K extends string>(load: () => Promise<Record<K, React.ComponentType>>, key: K) => lazy(() => load().then((m) => ({ default: m[key] })));
const Planner = lazyScreen(() => import("./screens/Planner"), "Planner");
const Assistant = lazyScreen(() => import("./screens/Assistant"), "Assistant");
const Goals = lazyScreen(() => import("./screens/Goals"), "Goals");
const Homework = lazyScreen(() => import("./screens/Homework"), "Homework");
const Insights = lazyScreen(() => import("./screens/Insights"), "Insights");
const More = lazyScreen(() => import("./screens/More"), "More");
const Notes = lazyScreen(() => import("./screens/Notes"), "Notes");
const Routines = lazyScreen(() => import("./screens/Routines"), "Routines");
const Search = lazyScreen(() => import("./screens/Search"), "Search");
const Study = lazyScreen(() => import("./screens/Study"), "Study");
const Tasks = lazyScreen(() => import("./screens/Tasks"), "Tasks");
const Settings = lazyScreen(() => import("./screens/Settings"), "Settings");

export function App() {
  const route = useRoute();
  const { settings } = useData();

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
  }, [settings.theme]);

  useEffect(() => {
    document.getElementById("main")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [route]);

  return (
    <>
      <Backdrop />
      <ErrorBoundary>
        <ComposerProvider>
          <AppShell>
            <div className="sr-only" role="status" aria-live="polite">{NAV.find((n) => n.route === route)?.label ?? route}</div>
            <Suspense fallback={<PageSkeleton />}>
            <div key={route} className="route-enter">
            {route === "today" && <Today />}
            {route === "planner" && <Planner />}
            {route === "tasks" && <Tasks />}
            {route === "assistant" && <Assistant />}
            {route === "homework" && <Homework />}
            {route === "study" && <Study />}
            {route === "notes" && <Notes />}
            {route === "routines" && <Routines />}
            {route === "goals" && <Goals />}
            {route === "insights" && <Insights />}
            {route === "search" && <Search />}
            {route === "more" && <More />}
            {route === "settings" && <Settings />}
            </div>
            </Suspense>
          </AppShell>
        </ComposerProvider>
      </ErrorBoundary>
    </>
  );
}

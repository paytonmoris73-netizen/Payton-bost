import { useEffect } from "react";
import { useData } from "./data/store";
import { AppShell } from "./layout/AppShell";
import { ComposerProvider } from "./forms/Composer";
import { useRoute } from "./lib/route";
import { Planner } from "./screens/Planner";
import { Assistant } from "./screens/Assistant";
import { Goals } from "./screens/Goals";
import { Homework } from "./screens/Homework";
import { Insights } from "./screens/Insights";
import { More } from "./screens/More";
import { Notes } from "./screens/Notes";
import { Routines } from "./screens/Routines";
import { Search } from "./screens/Search";
import { Study } from "./screens/Study";
import { Settings } from "./screens/Settings";
import { Tasks } from "./screens/Tasks";
import { Today } from "./screens/Today";
import { Backdrop } from "./ui/Backdrop";
import { ErrorBoundary } from "./ui/ErrorBoundary";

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
          </AppShell>
        </ComposerProvider>
      </ErrorBoundary>
    </>
  );
}

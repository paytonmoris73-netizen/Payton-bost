import { useEffect } from "react";
import { useData } from "./data/store";
import { AppShell } from "./layout/AppShell";
import { ComposerProvider } from "./forms/Composer";
import { useRoute } from "./lib/route";
import { Planner } from "./screens/Planner";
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
            {route === "settings" && <Settings />}
          </AppShell>
        </ComposerProvider>
      </ErrorBoundary>
    </>
  );
}

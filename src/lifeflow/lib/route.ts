import { useSyncExternalStore } from "react";
import type { IconName } from "../ui/Icon";

export interface NavItem { route: Route; label: string; icon: IconName; blurb: string }

/** Single source of truth for navigation. Add a screen here and in App.tsx. */
export const NAV: NavItem[] = [
  { route: "today", label: "Today", icon: "today", blurb: "Your day at a glance" },
  { route: "planner", label: "Planner", icon: "planner", blurb: "Calendar and schedule" },
  { route: "assistant", label: "Assistant", icon: "assistant", blurb: "Ask the AI for help" },
  { route: "homework", label: "Homework", icon: "homework", blurb: "Assignments and workspace" },
  { route: "study", label: "Study", icon: "study", blurb: "Flashcards and quizzes" },
  { route: "notes", label: "Notes", icon: "notes", blurb: "Write and organise" },
  { route: "tasks", label: "Tasks", icon: "tasks", blurb: "What needs doing" },
  { route: "routines", label: "Routines", icon: "routines", blurb: "Habits that fit your week" },
  { route: "goals", label: "Goals", icon: "goals", blurb: "Milestones and progress" },
  { route: "insights", label: "Insights", icon: "insights", blurb: "Your real activity" },
];

export type Route =
  | "today" | "planner" | "assistant" | "homework" | "study" | "notes" | "tasks" | "routines" | "goals" | "insights"
  | "search" | "more" | "settings";

const ALL: readonly string[] = [...NAV.map((n) => n.route), "search", "more", "settings"];

function raw() {
  return window.location.hash.replace(/^#\/?/, "");
}
function parse(): { route: Route; param: string } {
  const [r, ...rest] = raw().split("/");
  return { route: (ALL.includes(r) ? r : "today") as Route, param: decodeURIComponent(rest.join("/")) };
}

function subscribe(cb: () => void) {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}

export const useRoute = () => useSyncExternalStore(subscribe, () => parse().route);
/** The optional id after the route, e.g. #/notes/abc. */
export const useRouteParam = () => useSyncExternalStore(subscribe, () => parse().param);
export const hrefFor = (r: Route, param?: string) => `#/${r}${param ? `/${encodeURIComponent(param)}` : ""}`;

import { useSyncExternalStore } from "react";

export const ROUTES = ["today", "planner", "tasks", "settings"] as const;
export type Route = (typeof ROUTES)[number];

function current(): Route {
  const h = window.location.hash.replace(/^#\/?/, "");
  return (ROUTES as readonly string[]).includes(h) ? (h as Route) : "today";
}

function subscribe(cb: () => void) {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}

export const useRoute = () => useSyncExternalStore(subscribe, current);
export const hrefFor = (r: Route) => `#/${r}`;

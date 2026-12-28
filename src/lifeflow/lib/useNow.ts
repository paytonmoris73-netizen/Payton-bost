import { useEffect, useState } from "react";
import { minutesNowIn, todayIn } from "./dates";

/** Current local date/minutes in the given time zone; refreshes every 30s and on tab focus. */
export function useNow(timeZone: string) {
  const [, tick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => tick((n) => n + 1), 30_000);
    const onVis = () => document.visibilityState === "visible" && tick((n) => n + 1);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);
  const now = new Date();
  return { today: todayIn(timeZone, now), minutes: minutesNowIn(timeZone, now) };
}

/** A small hand-drawn icon set (stroke-based, 24x24, currentColor) — no external icon library. */
import type { ReactNode } from "react";

export type IconName =
  | "home" | "sparkle" | "camera" | "calendar" | "user" | "send" | "mic" | "mic-off" | "image" | "flip"
  | "check" | "x" | "chevron-right" | "chevron-left" | "chevron-down" | "plus" | "minus" | "flame" | "book"
  | "cards" | "quiz" | "note" | "target" | "clock" | "trophy" | "settings" | "bulb" | "bolt" | "map"
  | "alert" | "crown" | "play" | "pause" | "volume" | "search" | "trash" | "edit" | "download" | "upload"
  | "sun" | "moon" | "arrow-left" | "arrow-right" | "refresh" | "bookmark" | "layers" | "graph" | "shield"
  | "scan-line" | "mistake" | "stars" | "square" | "list" | "copy" | "zap" | "code";

const paths: Record<IconName, ReactNode> = {
  home: <path d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />,
  sparkle: <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z" />,
  camera: <><path d="M4 8a2 2 0 0 1 2-2h1.2l.9-1.5A2 2 0 0 1 9.8 3.5h4.4a2 2 0 0 1 1.7 1L16.8 6H18a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" /><circle cx="12" cy="12.5" r="3.3" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M3.5 9.5h17M8 3v4M16 3v4" /></>,
  user: <><circle cx="12" cy="8.5" r="3.5" /><path d="M4.5 20c.8-3.8 4-6 7.5-6s6.7 2.2 7.5 6" /></>,
  send: <path d="M4 12 20 4l-6 16-2.5-7L4 12z" />,
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></>,
  "mic-off": <><path d="M5.5 11a6.5 6.5 0 0 0 10.3 5.3M9 4.5A3 3 0 0 1 15 6v5c0 .4 0 .8-.1 1.2M12 17.5V21M3 3l18 18" /></>,
  image: <><rect x="3.5" y="4.5" width="17" height="15" rx="2" /><circle cx="8.5" cy="9.5" r="1.5" /><path d="m5 18 4.5-5 3 3.2L16 12l3 4.5" /></>,
  flip: <><path d="M4 7h11a4 4 0 0 1 4 4v1M4 7l3-3M4 7l3 3" /><path d="M20 17H9a4 4 0 0 1-4-4v-1M20 17l-3 3M20 17l-3-3" /></>,
  check: <path d="M4 12.5 9.5 18 20 6" />,
  x: <path d="M5 5l14 14M19 5 5 19" />,
  "chevron-right": <path d="m9 5 7 7-7 7" />,
  "chevron-left": <path d="m15 5-7 7 7 7" />,
  "chevron-down": <path d="m5 9 7 7 7-7" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  flame: <path d="M12 2c1 3-3 4.5-3 8a4 4 0 0 0 8 0c0-1.5-.7-2.3-1.2-3 .4 2-1 2.6-1.8 1.8-1-.9-.3-2.6-2-6.8zM9 14a3 3 0 0 0 6 0c0-1-.5-1.8-1-2.5-.3 1.6-1.6 1.9-2 1-1 .5-3 .3-3 1.5z" />,
  book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v18H6.5A2.5 2.5 0 0 0 4 23.5z" /><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v18h5.5A2.5 2.5 0 0 1 20 23.5z" /></>,
  cards: <><rect x="3.5" y="7" width="13" height="13" rx="2.2" transform="rotate(-6 10 13.5)" /><rect x="7.5" y="4" width="13" height="13" rx="2.2" /></>,
  quiz: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.2a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.1 1-1.1 1.8" /><circle cx="12" cy="16.6" r=".1" /></>,
  note: <><path d="M6 3.5h9l4 4V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1z" /><path d="M15 3.5V8h4M8 12h8M8 15.5h8M8 8.5h3" /></>,
  target: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><circle cx="12" cy="12" r=".3" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  trophy: <><path d="M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M7 5.5H4a3 3 0 0 0 3 4M17 5.5h3a3 3 0 0 1-3 4M10.5 14v3h-2v2.5h7V17h-2v-3" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M12 3v2.2M12 18.8V21M4.9 4.9l1.5 1.5M17.6 17.6l1.5 1.5M3 12h2.2M18.8 12H21M4.9 19.1l1.5-1.5M17.6 6.4l1.5-1.5" /></>,
  bulb: <><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1.1 1.2 1.1 2.2h5c0-1 .5-1.7 1.1-2.2A6 6 0 0 0 12 3z" /></>,
  bolt: <path d="M13 3 5 13.5h5L10 21l8-10.5h-5z" />,
  map: <><path d="M9 4.5 4 6.5v13l5-2 6 2 5-2v-13l-5 2z" /><path d="M9 4.5v13M15 6.5v13" /></>,
  alert: <><path d="M12 3.5 21.5 20h-19z" /><path d="M12 9.5v4.2M12 17v.1" /></>,
  crown: <><path d="M4 8.5 8 12l4-7 4 7 4-3.5V18H4z" /><path d="M4 18h16v2H4z" /></>,
  play: <path d="M7 4.5v15l13-7.5z" />,
  pause: <><rect x="6" y="4.5" width="4.5" height="15" rx="1" /><rect x="13.5" y="4.5" width="4.5" height="15" rx="1" /></>,
  volume: <><path d="M4 9.5h3.5L13 5.5v13L7.5 14.5H4z" /><path d="M17 8.3a5 5 0 0 1 0 7.4M19.5 5.8a9 9 0 0 1 0 12.4" /></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m20 20-5-5" /></>,
  trash: <><path d="M4.5 7h15M9.5 7V5a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 14.5 5v2M6.5 7l1 12.5a1.5 1.5 0 0 0 1.5 1.5h6a1.5 1.5 0 0 0 1.5-1.5L17.5 7" /></>,
  edit: <><path d="M4 20h4.2L18.8 9.4a2 2 0 0 0 0-2.8l-1.4-1.4a2 2 0 0 0-2.8 0L4 15.8z" /><path d="m13.5 6.5 4 4" /></>,
  download: <><path d="M12 3.5v11M8 11l4 4 4-4" /><path d="M4.5 17.5V19a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-1.5" /></>,
  upload: <><path d="M12 15.5v-11M8 8l4-4 4 4" /><path d="M4.5 17.5V19a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-1.5" /></>,
  sun: <><circle cx="12" cy="12" r="4.3" /><path d="M12 2.5v2.3M12 19.2v2.3M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.3M19.2 12h2.3M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" /></>,
  moon: <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" />,
  "arrow-left": <path d="M19 12H5M11 6l-6 6 6 6" />,
  "arrow-right": <path d="M5 12h14M13 6l6 6-6 6" />,
  refresh: <path d="M4 10a8 8 0 0 1 14-4.9M20 14a8 8 0 0 1-14 4.9M4 4v5h5M20 20v-5h-5" />,
  bookmark: <path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" />,
  layers: <><path d="m12 3 9 5-9 5-9-5z" /><path d="m3 13 9 5 9-5M3 18l9 5 9-5" /></>,
  graph: <path d="M4 20V4M4 20h16M8 17V9M12.5 17v-5M17 17V6" />,
  shield: <path d="M12 3.5 19.5 6.5V12c0 5-3.3 7.8-7.5 9.5-4.2-1.7-7.5-4.5-7.5-9.5V6.5z" />,
  "scan-line": <><path d="M4.5 7V5.5a1.5 1.5 0 0 1 1.5-1.5h2M19.5 7V5.5A1.5 1.5 0 0 0 18 4h-2M4.5 17v1.5A1.5 1.5 0 0 0 6 20h2M19.5 17v1.5a1.5 1.5 0 0 1-1.5 1.5h-2" /><path d="M4.5 12h15" /></>,
  mistake: <><circle cx="12" cy="12" r="9" /><path d="M9 9l6 6M15 9l-6 6" /></>,
  stars: <><path d="M6 4l1 2.8L10 8l-3 1.2L6 12l-1-2.8L2 8l3-1.2z" /><path d="M16 10l1.6 4.4L22 16l-4.4 1.6L16 22l-1.6-4.4L10 16l4.4-1.6z" /></>,
  square: <rect x="4" y="4" width="16" height="16" rx="3" />,
  list: <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />,
  copy: <><rect x="8.5" y="8.5" width="11" height="11" rx="2" /><path d="M5.5 15.5h-1a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>,
  zap: <path d="M13 2 4 14h6l-1 8 9-12h-6z" />,
  code: <path d="M8.5 7.5 3 12l5.5 4.5M15.5 7.5 21 12l-5.5 4.5M13.5 5l-3 14" />,
};

export function Icon({ name, size = 20, className = "", strokeWidth = 1.8 }: { name: IconName; size?: number; className?: string; strokeWidth?: number }) {
  const filled = name === "home" || name === "flame" || name === "sparkle" || name === "bolt" || name === "zap" || name === "send" || name === "crown" || name === "play" || name === "pause" || name === "bookmark";
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

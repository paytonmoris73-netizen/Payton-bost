/** A tiny, safe renderer for the handful of markdown bits tutor replies use: **bold** and line breaks. No HTML injection — everything stays as text nodes. */
import { Fragment, createElement, type ReactNode } from "react";

export function renderInline(text: string): ReactNode {
  const lines = text.split("\n");
  return lines.map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g).filter((p) => p.length > 0);
    const nodes = parts.map((part, j) => {
      const m = part.match(/^\*\*([^*]+)\*\*$/);
      return m ? createElement("strong", { key: j }, m[1]) : createElement(Fragment, { key: j }, part);
    });
    return createElement(Fragment, { key: i }, nodes, i < lines.length - 1 ? createElement("br") : null);
  });
}

import type { ElementType, HTMLAttributes, ReactNode } from "react";

interface GlassProps extends HTMLAttributes<HTMLElement> {
  as?: ElementType;
  tone?: "default" | "strong" | "subtle";
  pad?: "none" | "sm" | "md";
  href?: string;
  children?: ReactNode;
}

/** The one glass surface primitive. Screens compose it; they never restyle glass themselves. */
export function Glass({ as: Tag = "div", tone = "default", pad = "md", className = "", ...rest }: GlassProps) {
  const cls = [
    "glass",
    tone !== "default" ? `glass--${tone}` : "",
    pad === "md" ? "glass--pad" : pad === "sm" ? "glass--pad-sm" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  return <Tag className={cls} {...rest} />;
}

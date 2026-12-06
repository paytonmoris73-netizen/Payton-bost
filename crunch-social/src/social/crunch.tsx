/* Crunch Social is its own app. Recipe pages, the Food Combiner, the Marketplace and cook mode live in the main
   Crunch app, so links to them open Crunch (set VITE_CRUNCH_URL when you deploy; defaults to the local dev server). */
import type { AnchorHTMLAttributes, ReactNode } from "react";

export const CRUNCH_URL = (import.meta.env.VITE_CRUNCH_URL as string | undefined)?.replace(/\/$/, "") || "http://localhost:5173";
export const crunchUrl = (path: string) => CRUNCH_URL + (path.startsWith("/") ? path : "/" + path);

export function CrunchLink({ to, children, ...rest }: { to: string; children: ReactNode } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  return <a href={crunchUrl(to)} target="_blank" rel="noopener" {...rest}>{children}</a>;
}

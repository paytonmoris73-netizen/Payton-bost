/* Crunch Social (Shorts, videos, posts, stories, communities) is a separate app in /crunch-social.
   Set VITE_SOCIAL_URL to where it's deployed; locally its dev server runs on port 5175. */
export const SOCIAL_URL = (import.meta.env.VITE_SOCIAL_URL as string | undefined)?.replace(/\/$/, "") || "http://localhost:5175";
export const socialUrl = (path = "/") => SOCIAL_URL + (path.startsWith("/") ? path : "/" + path);

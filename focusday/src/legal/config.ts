/**
 * Details the legal pages need that only the operator knows. Set them at BUILD time in `.env`
 * (Vite inlines VITE_* variables). Until the required ones are filled in, the legal pages show a
 * visible "draft" banner so unfinished text can't go live unnoticed.
 */
const env = import.meta.env;
const v = (x: unknown) => (typeof x === "string" ? x.trim() : "");

export const LEGAL = {
  /** Legal name of the person or company running FocusDay. */
  operator: v(env.VITE_OPERATOR_NAME),
  /** Where people can send privacy and support requests. */
  contactEmail: v(env.VITE_CONTACT_EMAIL),
  /** e.g. "the State of California, USA" or "England and Wales". */
  governingLaw: v(env.VITE_GOVERNING_LAW),
  /** Who delivers your email (e.g. Postmark). */
  emailProvider: v(env.VITE_EMAIL_PROVIDER),
  /** Who hosts the app and database (e.g. Fly.io). */
  hostingProvider: v(env.VITE_HOSTING_PROVIDER),
};

export const LAST_UPDATED = "December 23, 2026";
export const MIN_AGE = 16;

const LABELS: Record<keyof typeof LEGAL, string> = {
  operator: "company or operator name",
  contactEmail: "contact email",
  governingLaw: "governing law",
  emailProvider: "email provider",
  hostingProvider: "hosting provider",
};

export const missingFields = (Object.keys(LEGAL) as (keyof typeof LEGAL)[])
  .filter((k) => !LEGAL[k])
  .map((k) => LABELS[k]);

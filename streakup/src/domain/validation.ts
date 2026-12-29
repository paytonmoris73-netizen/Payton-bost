// First-line content screening. It catches obvious unsafe requests; it is not a
// substitute for moderation before anything is shown to other people.
const UNSAFE: RegExp[] = [
  /\b(weight[\s-]?loss|lose\s+\d*\s*(weight|pounds|lbs|kg|kilos)|diet(ing)?|calorie|fasting|starv\w*|skip(ping)?\s+(a\s+)?(meals?|breakfast|lunch|dinner)|thigh gap|purg(e|ing))\b/i,
  /\b(dares?|hold(ing)?\s+(your\s+)?breath|chok(e|ing)|blackout|fire\s+challenge|roof(top)?|train\s?tracks?|jump(ing)?\s+off)\b/i,
  /\b(alcohol|beer|vodka|shots?\s+of|vap(e|ing)|nicotine|drugs?|pills?|stay(ing)?\s+up\s+all\s+night|no\s+sleep)\b/i,
  /\b(self[\s-]?harm|cut(ting)?\s+yourself|suicid\w*|hurt(ing)?\s+(yourself|someone|an?\s+animal))\b/i,
];

export const isUnsafeText = (text: string) => UNSAFE.some((r) => r.test(text));

export const UNSAFE_MESSAGE =
  'STREAKUP can’t host dares, diet or weight goals, or anything that could hurt someone. Try rewording it around a safe everyday action.';

export interface ChallengeDraft {
  title: string;
  description: string;
  minutes: string;
}

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

export const validateChallenge = (d: ChallengeDraft): FieldErrors<ChallengeDraft> => {
  const errors: FieldErrors<ChallengeDraft> = {};
  const title = d.title.trim();
  const description = d.description.trim();
  if (title.length < 3 || title.length > 60) errors.title = 'Use 3 to 60 characters.';
  else if (isUnsafeText(title)) errors.title = UNSAFE_MESSAGE;
  if (description.length < 10 || description.length > 280) errors.description = 'Describe it in 10 to 280 characters.';
  else if (isUnsafeText(description)) errors.description = UNSAFE_MESSAGE;
  const minutes = Number(d.minutes);
  if (!/^\d+$/.test(d.minutes.trim()) || minutes < 1 || minutes > 120) errors.minutes = 'Whole minutes from 1 to 120.';
  return errors;
};

export interface ProfileDraft {
  displayName: string;
  username: string;
  bio: string;
}

export const validateProfile = (p: ProfileDraft): FieldErrors<ProfileDraft> => {
  const errors: FieldErrors<ProfileDraft> = {};
  const name = p.displayName.trim();
  if (name.length < 1 || name.length > 30) errors.displayName = 'Use 1 to 30 characters.';
  else if (isUnsafeText(name)) errors.displayName = 'Please choose a different name.';
  if (!/^[a-z0-9_]{3,20}$/.test(p.username)) errors.username = '3 to 20 lowercase letters, numbers or underscores.';
  if (p.bio.length > 160) errors.bio = 'Keep it to 160 characters.';
  else if (isUnsafeText(p.bio)) errors.bio = UNSAFE_MESSAGE;
  return errors;
};

export const validateCircleName = (name: string): string | undefined => {
  const n = name.trim();
  if (n.length < 2 || n.length > 32) return 'Use 2 to 32 characters.';
  if (isUnsafeText(n)) return 'Please choose a different name.';
  return undefined;
};

/** Invite codes skip look-alike characters (0/O, 1/I/L). */
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const normalizeCode = (raw: string) => raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
export const makeCode = (random: () => number = Math.random) =>
  Array.from({ length: 6 }, () => CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)]).join('');

export const ageBandFromYear = (year: number, now: number): 'under13' | 'teen' | 'adult' => {
  // Only the year is asked, so assume the birthday hasn't happened yet (the protective choice).
  const age = now - year - 1;
  return age < 13 ? 'under13' : age < 18 ? 'teen' : 'adult';
};

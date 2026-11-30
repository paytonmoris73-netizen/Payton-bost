import type { ThemeId } from "./types";

export interface Theme {
  id: ThemeId;
  name: string;
  /** Unlocks at this level. */
  level: number;
  luna: string;
  light: string;
  dark: string;
}

export const THEMES: Theme[] = [
  { id: "moon", name: "Moonlight", level: 1, luna: "201 187 232", light: "226 217 245", dark: "154 136 201" },
  { id: "tide", name: "Tide", level: 2, luna: "160 205 232", light: "199 228 245", dark: "112 163 201" },
  { id: "sage", name: "Sage", level: 3, luna: "159 211 180", light: "199 232 212", dark: "112 175 138" },
  { id: "ember", name: "Ember", level: 4, luna: "232 187 160", light: "245 217 199", dark: "201 143 112" },
  { id: "rose", name: "Rose", level: 5, luna: "232 160 187", light: "245 199 217", dark: "201 112 143" },
];

export const themeById = (id: ThemeId): Theme => THEMES.find((t) => t.id === id) ?? THEMES[0];

import type { Category, Priority, Repeat } from "../data/types";

export const CATEGORY_LABEL: Record<Category, string> = {
  personal: "Personal", school: "School", work: "Work", projects: "Projects", other: "Other",
};
export const PRIORITY_LABEL: Record<Priority, string> = { low: "Low", medium: "Medium", high: "High" };
export const REPEAT_LABEL: Record<Repeat, string> = { none: "Does not repeat", daily: "Every day", weekly: "Every week", monthly: "Every month" };
export const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

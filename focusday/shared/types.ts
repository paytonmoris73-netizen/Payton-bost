export type Energy = "low" | "ok" | "high";

export interface Task {
  id: string;
  title: string;
  minutes: number;
  /** A tiny, concrete action that takes under two minutes. Lowers the cost of starting. */
  firstStep: string;
  done: boolean;
  skipped: boolean;
  /** Extra micro-steps, filled in when the user taps "I'm stuck". */
  steps?: string[];
}

export interface Plan {
  date: string; // YYYY-MM-DD
  summary: string;
  tasks: Task[];
  parked: string[];
  tip: string;
  demo: boolean;
  /** ms timestamp of the last local edit; used to pick the newest copy when syncing. */
  updatedAt?: number;
}

export interface PlanRequest {
  dump: string;
  hours: number;
  energy: Energy;
}

export interface UnstickRequest {
  title: string;
  firstStep: string;
}

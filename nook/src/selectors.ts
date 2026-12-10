/** Derived stats computed from raw store state — never stored twice, so they can't drift out of sync. */
import { pct, startOfDay } from "./lib";
import { computeStreak, levelFromXp } from "./gamify";
import type { Mistake, QuizResult, StudySession, TopicMastery } from "./types";

export function topicMasteries(results: QuizResult[]): TopicMastery[] {
  const map = new Map<string, TopicMastery>();
  for (const r of results) {
    const key = `${r.subjectId ?? "general"}::${r.topic}`;
    const existing = map.get(key) ?? { subjectId: r.subjectId ?? "general", topic: r.topic, correct: 0, total: 0, lastPracticed: 0 };
    for (const a of r.attempts) {
      existing.total++;
      if (a.correct) existing.correct++;
    }
    existing.lastPracticed = Math.max(existing.lastPracticed, r.at);
    map.set(key, existing);
  }
  return [...map.values()];
}

export function weakestTopic(masteries: TopicMastery[]): TopicMastery | null {
  const meaningful = masteries.filter((m) => m.total >= 3);
  if (meaningful.length === 0) return null;
  return meaningful.sort((a, b) => pct(a.correct, a.total) - pct(b.correct, b.total))[0];
}

export function strongestTopic(masteries: TopicMastery[]): TopicMastery | null {
  const meaningful = masteries.filter((m) => m.total >= 3);
  if (meaningful.length === 0) return null;
  return meaningful.sort((a, b) => pct(b.correct, b.total) - pct(a.correct, a.total))[0];
}

/** Tailwind classes for a topic chip, color-coded by real measured accuracy — shared by KnowledgeMap and Universe so the two stay visually consistent. */
export function masteryColorClass(m: TopicMastery): string {
  if (m.total < 3) return "border-line bg-surface-2 text-ink-faint";
  const p = pct(m.correct, m.total);
  if (p >= 75) return "border-green/50 bg-green-soft text-ink";
  if (p >= 50) return "border-amber/50 bg-amber-soft text-ink";
  return "border-red/50 bg-red-soft text-ink";
}

/** Topics with enough attempts to mean something, but real accuracy below a passing bar — the honest "needs practice" list. */
export function topicsNeedingPractice(masteries: TopicMastery[], subjectId?: string): TopicMastery[] {
  return masteries.filter((m) => m.total >= 3 && pct(m.correct, m.total) < 60 && (subjectId === undefined || m.subjectId === subjectId)).sort((a, b) => pct(a.correct, a.total) - pct(b.correct, b.total));
}

export function subjectAccuracy(masteries: TopicMastery[], subjectId: string): number {
  const rows = masteries.filter((m) => m.subjectId === subjectId);
  const correct = rows.reduce((s, r) => s + r.correct, 0);
  const total = rows.reduce((s, r) => s + r.total, 0);
  return pct(correct, total);
}

export function activeDaysFrom(sessions: StudySession[], extra: number[] = []): number[] {
  return [...sessions.map((s) => s.at), ...extra];
}

export function currentStreak(sessions: StudySession[], extra: number[] = [], now = Date.now()): number {
  return computeStreak(activeDaysFrom(sessions, extra), now);
}

export function totalStudyMinutes(sessions: StudySession[], sinceMs = 0): number {
  return sessions.filter((s) => s.at >= sinceMs).reduce((sum, s) => sum + s.minutes, 0);
}

export function todayMinutes(sessions: StudySession[], now = Date.now()): number {
  return totalStudyMinutes(sessions, startOfDay(now));
}

export function weekMinutes(sessions: StudySession[], now = Date.now()): number {
  return totalStudyMinutes(sessions, startOfDay(now) - 6 * 86_400_000);
}

export function levelInfo(xp: number) {
  return levelFromXp(xp);
}

export interface MistakePattern {
  key: string;
  topic: string;
  subjectId: string | null;
  count: number;
  mistakeIds: string[];
}

/** Clusters unresolved mistakes by topic so a repeated weak spot surfaces as one pattern, not N separate entries. */
export function detectMistakePatterns(mistakes: Mistake[]): MistakePattern[] {
  const map = new Map<string, MistakePattern>();
  for (const m of mistakes.filter((m) => !m.resolved)) {
    const key = m.topic.toLowerCase().trim();
    const existing = map.get(key) ?? { key, topic: m.topic, subjectId: m.subjectId, count: 0, mistakeIds: [] };
    existing.count++;
    existing.mistakeIds.push(m.id);
    map.set(key, existing);
  }
  return [...map.values()].filter((p) => p.count >= 2).sort((a, b) => b.count - a.count);
}

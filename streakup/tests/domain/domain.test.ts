import { describe, expect, it } from 'vitest';
import { LIBRARY } from '@/data/challenges';
import { newlyUnlocked } from '@/domain/achievements';
import { dailyDrop } from '@/domain/dailyDrop';
import { addDays, monthGrid, toDateKey, weekKey } from '@/domain/dates';
import { mergeState } from '@/domain/merge';
import { parseRelayCode, relayCode, relayLink } from '@/domain/relay';
import { defaultNotificationPrefs, planNotifications } from '@/domain/reminders';
import { emptyRest, setRestWeekdays, streakStats, toggleRestDate, weekMomentum } from '@/domain/streaks';
import type { Completion } from '@/domain/types';
import { ageBandFromYear, isUnsafeText, makeCode, validateChallenge } from '@/domain/validation';

const TODAY = '2026-03-12'; // a Thursday
const done = (...offsets: number[]) => offsets.map((n) => ({ dateKey: addDays(TODAY, -n) }));
const completion = (offset: number, extra: Partial<Completion> = {}): Completion => ({
  id: `x_${offset}_${Math.random()}`, challengeId: 'x', title: 'x', category: 'focus', level: 'quick', minutes: 1,
  dateKey: addDays(TODAY, -offset), at: 0, circleIds: [], ...extra,
});

describe('dates', () => {
  it('crosses months, years and leap days', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(weekKey('2026-03-15')).toBe('2026-03-09'); // Sunday belongs to the week that began Monday
    expect(monthGrid(2026, 2).filter(Boolean)).toHaveLength(31);
    expect(toDateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});

describe('streaks', () => {
  it('is zero with no history', () => {
    expect(streakStats([], emptyRest(), TODAY)).toMatchObject({ current: 0, best: 0, total: 0, doneToday: false });
  });
  it('does not break while today is still open', () => {
    expect(streakStats(done(1, 2, 3), emptyRest(), TODAY).current).toBe(3);
  });
  it('resets the active streak after a missed day but keeps best and lifetime', () => {
    const s = streakStats(done(2, 3, 4, 5), emptyRest(), TODAY);
    expect(s).toMatchObject({ current: 0, best: 4, total: 4 });
  });
  it('counts several completions in a day as one streak day', () => {
    expect(streakStats(done(0, 0, 0), emptyRest(), TODAY)).toMatchObject({ current: 1, total: 3 });
  });
  it('lets rest days bridge a gap without adding to it', () => {
    const rest = { history: [], dates: [addDays(TODAY, -1)] };
    expect(streakStats(done(0, 2, 3), rest, TODAY).current).toBe(3);
  });
  it('honours weekly rest days only from when they were set', () => {
    // Tuesday is missed; a schedule added today must not repair it.
    const late = setRestWeekdays(emptyRest(), [2], TODAY);
    expect(streakStats(done(0, 1, 3), late, TODAY).current).toBe(2);
    const early = setRestWeekdays(emptyRest(), [2], '2026-01-01');
    expect(streakStats(done(0, 1, 3), early, TODAY).current).toBe(3);
  });
  it('refuses backdated and excessive one-off rest days', () => {
    expect(toggleRestDate(emptyRest(), addDays(TODAY, -1), TODAY).dates).toEqual([]);
    let rest = emptyRest();
    for (const d of [0, 1, 2]) rest = toggleRestDate(rest, addDays(TODAY, d), TODAY);
    expect(rest.dates).toHaveLength(2);
  });
  it('measures the week against planned days', () => {
    const rest = setRestWeekdays(emptyRest(), [6, 0], '2026-01-01');
    expect(weekMomentum(done(0, 1), rest, TODAY)).toMatchObject({ activeDays: 2, plannedDays: 5, rate: 0.4 });
  });
});

describe('achievements', () => {
  const input = (completions: Completion[]) => ({ completions, rest: emptyRest(), joinedWeekly: [], customCount: 0, today: TODAY });
  it('unlocks first step and a three-day streak once', () => {
    expect(newlyUnlocked(input([completion(0), completion(1), completion(2)]), {})).toEqual(['first_step', 'three_in_a_row']);
    expect(newlyUnlocked(input([completion(0)]), { first_step: 1 })).toEqual([]);
  });
  it('rewards weekly goals, variety and circle participation', () => {
    const list = (['learn', 'create', 'focus', 'kindness', 'focus'] as const).map((category, i) => completion(i % 4, { category, circleIds: i ? [] : ['c'] }));
    const ids = newlyUnlocked({ ...input(list), joinedWeekly: [{ weeklyId: 'w-five', weekKey: weekKey(TODAY) }] }, {});
    expect(ids).toEqual(expect.arrayContaining(['explorer', 'team_player', 'week_builder']));
  });
});

describe('library and daily drop', () => {
  it('has unique ids, three levels each and only safe wording', () => {
    expect(new Set(LIBRARY.map((c) => c.id)).size).toBe(LIBRARY.length);
    for (const c of LIBRARY) {
      const missions = Object.values(c.levels).map((l) => l.mission);
      expect(new Set(missions).size).toBe(3);
      expect([c.title, c.description, ...missions].filter(isUnsafeText)).toEqual([]);
      expect(parseRelayCode(relayCode(c.id))).toBe(c.id);
    }
  });
  it('is stable within a day, changes the next, and respects interests', () => {
    const a = dailyDrop(LIBRARY, TODAY, ['learn'], 'flexible');
    expect(dailyDrop(LIBRARY, TODAY, ['learn'], 'flexible')).toBe(a);
    expect(dailyDrop(LIBRARY, addDays(TODAY, 1), ['learn'], 'flexible')).not.toBe(a);
    expect(a.category).toBe('learn');
  });
});

describe('input safety', () => {
  it('rejects dares and diet goals but allows everyday wording', () => {
    for (const bad of ['Weight loss week', 'Skip breakfast', 'A dare for friends', 'Hold your breath']) expect(isUnsafeText(bad)).toBe(true);
    for (const ok of ['Drink a glass of water', 'Walk to the shop', 'Call your grandparent']) expect(isUnsafeText(ok)).toBe(false);
  });
  it('validates challenge fields', () => {
    expect(Object.keys(validateChallenge({ title: 'a', description: 'short', minutes: '0' }))).toEqual(['title', 'description', 'minutes']);
    expect(validateChallenge({ title: 'Water herbs', description: 'Water every pot on the sill', minutes: '5' })).toEqual({});
  });
  it('treats age conservatively and makes unambiguous codes', () => {
    expect(ageBandFromYear(2013, 2026)).toBe('under13');
    expect(ageBandFromYear(2012, 2026)).toBe('teen');
    expect(ageBandFromYear(2000, 2026)).toBe('adult');
    expect(makeCode()).toMatch(/^[A-HJKMNP-Z2-9]{6}$/);
  });
});

describe('sharing, reminders and sync', () => {
  it('never invents a link', () => {
    expect(relayLink('fo-read', undefined)).toBeNull();
    expect(relayLink('fo-read', 'https://example.test/')).toBe('https://example.test/relay/fo-read');
    expect(parseRelayCode('https://example.test/relay/fo-read')).toBe('fo-read');
    expect(parseRelayCode('nonsense')).toBeNull();
  });
  it('schedules nothing by default', () => {
    expect(planNotifications(defaultNotificationPrefs(), true)).toEqual([]);
    expect(planNotifications({ ...defaultNotificationPrefs(), dailyDrop: true, circleWeekly: true }, false)).toHaveLength(1);
  });
  it('merges a first sync and then lets the newer side win', () => {
    const base = { rest: emptyRest(), custom: [], joinedWeekly: [], showcase: [], interests: [], timePref: 'flexible' as const };
    const local = { ...base, saved: ['a'], updatedAt: 1 };
    const remote = { ...base, saved: ['b'], updatedAt: 2 };
    expect(mergeState(local, remote, false).saved).toEqual(['b', 'a']);
    expect(mergeState(local, remote, true).saved).toEqual(['b']);
    expect(mergeState({ ...local, updatedAt: 3 }, remote, true).saved).toEqual(['a']);
  });
});

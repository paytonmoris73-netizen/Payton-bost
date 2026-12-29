import { describe, expect, it } from 'vitest';
import { LIBRARY } from '@/data/challenges';
import { newlyUnlocked } from '@/domain/achievements';
import { availability, buildDrop, recommend, type Taste } from '@/domain/engine';
import { levelFor } from '@/domain/levels';
import { dailyRecap, recapLines } from '@/domain/recap';
import { acceptRest, serverRecord } from '@/domain/server';
import { MAX_REWARDED_PER_DAY, rewardLedger, totalPoints } from '@/domain/rewards';
import { weeklyById, weeklyProgress, weeklyStatus } from '@/domain/weekly';
import { addDays, monthGrid, toDateKey, weekKey } from '@/domain/dates';
import { mergeState } from '@/domain/merge';
import { parseRelayCode, relayCode, relayLink } from '@/domain/relay';
import { defaultNotificationPrefs, planNotifications } from '@/domain/reminders';
import { daysAway, emptyRest, endBreak, monthParticipation, planBreak, setRestWeekdays, streakStats, toggleRestDate, weekMomentum } from '@/domain/streaks';
import type { Challenge, Completion, DailyDrop } from '@/domain/types';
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

describe('time zones, midnight and breaks', () => {
  it('records the local day on either side of midnight', () => {
    expect(toDateKey(new Date(2026, 2, 12, 23, 59, 59))).toBe(TODAY);
    expect(toDateKey(new Date(2026, 2, 13, 0, 0, 0))).toBe(addDays(TODAY, 1));
  });
  it('steps one calendar day at a time across daylight saving changes', () => {
    for (const day of ['2026-03-07', '2026-03-28', '2026-10-24', '2026-10-31']) {
      const next = addDays(day, 1);
      expect(addDays(next, -1)).toBe(day);
      expect(streakStats([{ dateKey: day }, { dateKey: next }], emptyRest(), next).current).toBe(2);
    }
  });
  it('keeps a completion dated tomorrow after flying west', () => {
    const list = [{ dateKey: addDays(TODAY, -1) }, { dateKey: TODAY }, { dateKey: addDays(TODAY, 1) }];
    expect(streakStats(list, emptyRest(), TODAY)).toMatchObject({ current: 3, doneToday: true });
  });
  it('ignores completions dated far in the future', () => {
    expect(streakStats([{ dateKey: addDays(TODAY, 40) }], emptyRest(), TODAY)).toMatchObject({ current: 0, best: 0 });
  });
  it('bridges a planned break and never backdates one', () => {
    const rest = planBreak(emptyRest(), addDays(TODAY, -3), 3, addDays(TODAY, -3));
    expect(streakStats(done(0, 4, 5), rest, TODAY).current).toBe(3);
    expect(planBreak(emptyRest(), addDays(TODAY, -1), 3, TODAY).breaks).toBeUndefined();
    expect(planBreak(emptyRest(), TODAY, 90, TODAY).breaks).toEqual([{ from: TODAY, to: addDays(TODAY, 13) }]);
  });
  it('ends a break early without rewriting days already rested', () => {
    const rest = planBreak(emptyRest(), addDays(TODAY, -2), 7, addDays(TODAY, -2));
    expect(endBreak(rest, TODAY).breaks).toEqual([{ from: addDays(TODAY, -2), to: addDays(TODAY, -1) }]);
    expect(endBreak(planBreak(emptyRest(), addDays(TODAY, 2), 3, TODAY), TODAY).breaks).toEqual([]);
  });
  it('counts missed days and monthly participation without rest days', () => {
    expect(daysAway(done(3), emptyRest(), TODAY)).toBe(2);
    expect(daysAway([], emptyRest(), TODAY)).toBeNull();
    expect(monthParticipation(done(0, 1), { history: [], dates: [addDays(TODAY, -2)] }, TODAY)).toMatchObject({ active: 2, planned: 11 });
  });
});

const taste = (extra: Partial<Taste> = {}): Taste => ({
  interests: ['learn'], timePref: 'flexible', completions: [], feedback: {}, dismissed: [], today: TODAY, ...extra,
});
const real = (id: string, offset = 0, extra: Partial<Completion> = {}) => {
  const c = LIBRARY.find((x) => x.id === id)!;
  return completion(offset, { id: `${id}_${addDays(TODAY, -offset)}`, challengeId: id, title: c.title, category: c.category, ...extra });
};

describe('challenge library', () => {
  it('has at least 150 distinct, complete and safe challenges with relay-safe ids', () => {
    expect(LIBRARY.length).toBeGreaterThanOrEqual(150);
    for (const key of ['id', 'title', 'description', 'instructions'] as const)
      expect(new Set(LIBRARY.map((c) => c[key])).size).toBe(LIBRARY.length);
    for (const c of LIBRARY) {
      expect([c.title, c.description, c.instructions].filter(isUnsafeText)).toEqual([]);
      expect(parseRelayCode(relayCode(c.id))).toBe(c.id);
      expect(c.minutes).toBeGreaterThan(0);
    }
  });
  it('offers every tier in every category', () => {
    for (const category of new Set(LIBRARY.map((c) => c.category)))
      expect(new Set(LIBRARY.filter((c) => c.category === category).map((c) => c.tier)).size).toBe(3);
  });
});

describe('daily drop and recommendations', () => {
  it('offers one of each tier from different categories, stable within a day', () => {
    const drop = buildDrop(LIBRARY, taste(), []);
    const picks = Object.values(drop.ids).map((id) => LIBRARY.find((c) => c.id === id)!);
    expect(picks.map((c) => c.tier)).toEqual(['quick', 'standard', 'stretch']);
    expect(new Set(picks.map((c) => c.category)).size).toBe(3);
    expect(buildDrop(LIBRARY, taste(), [])).toEqual(drop);
  });
  it('does not repeat an offer within two weeks', () => {
    const history: DailyDrop[] = [];
    for (let i = 0; i < 14; i++) history.push(buildDrop(LIBRARY, taste({ today: addDays(TODAY, i) }), history));
    const all = history.flatMap((d) => Object.values(d.ids));
    expect(new Set(all).size).toBe(all.length);
  });
  it('leaves out dismissed ideas and respects feedback', () => {
    const first = recommend(LIBRARY, taste(), 5);
    const again = recommend(LIBRARY, taste({ dismissed: [first[0]!.id] }), 5);
    expect(again.map((c) => c.id)).not.toContain(first[0]!.id);
    expect(recommend(LIBRARY, taste({ interests: [], feedback: { 'ki-thanks': 1 } }), 3).map((c) => c.id)).toContain('ki-thanks');
  });
});

describe('availability', () => {
  const custom = (frequency: Challenge['frequency']): Challenge => ({ ...LIBRARY[0]!, id: 'custom-a', frequency });
  const on = (offset: number) => [completion(offset, { challengeId: 'custom-a' })];
  it('allows each challenge once a day and follows its frequency', () => {
    expect(availability(custom('daily'), on(0), TODAY).ok).toBe(false);
    expect(availability(custom('daily'), on(1), TODAY).ok).toBe(true);
    expect(availability(custom('flexible'), on(1), TODAY).ok).toBe(true);
    expect(availability(custom('once'), on(30), TODAY).ok).toBe(false);
    expect(availability(custom('weekly'), on(2), TODAY).ok).toBe(false);
    expect(availability(custom('weekly'), on(7), TODAY).ok).toBe(true);
    expect(availability(custom('weekdays'), [], '2026-03-14').ok).toBe(false);
    expect(availability({ ...custom('daily'), archived: true }, [], TODAY).ok).toBe(false);
  });
});

describe('points and levels', () => {
  const ledger = (completions: Completion[], unlocked = {}, joinedWeekly: { weeklyId: string; weekKey: string }[] = []) =>
    rewardLedger({ completions, unlocked, joinedWeekly });
  it('awards a mission, a new category and a circle bonus once each', () => {
    const c = real('le-word', 0, { circleIds: ['c'] });
    expect(totalPoints(ledger([c]))).toBe(20 + 15 + 5);
    expect(totalPoints(ledger([real('le-word'), real('le-map', 1)]))).toBe(20 + 20 + 15);
  });
  it('takes the value from the library, never from the record', () => {
    expect(totalPoints(ledger([real('le-newword', 0, { level: 'stretch', category: 'focus' })]))).toBe(10 + 15);
    expect(ledger([completion(0, { challengeId: 'made-up' })])).toEqual([]);
  });
  it('limits how much a single day can earn', () => {
    const many = LIBRARY.slice(0, 20).map((c) => real(c.id));
    expect(ledger(many).filter((r) => r.kind === 'mission')).toHaveLength(MAX_REWARDED_PER_DAY);
    const customs = [1, 2, 3, 4].map((n) => completion(0, { id: `custom-${n}_${TODAY}`, challengeId: `custom-${n}` }));
    expect(ledger(customs).filter((r) => r.kind === 'mission')).toHaveLength(2);
  });
  it('rewards a weekly mission and an achievement exactly once, with stable ids', () => {
    const list = ['fo-five', 'fo-one', 'fo-single', 'fo-read'].map((id, i) => real(id, i % 3));
    const joined = [{ weeklyId: 'w-focus', weekKey: weekKey(TODAY) }, { weeklyId: 'w-focus', weekKey: weekKey(TODAY) }];
    const out = ledger(list, { first_step: 5 }, joined);
    expect(out.filter((r) => r.kind === 'weekly')).toHaveLength(1);
    expect(out.filter((r) => r.kind === 'achievement')).toHaveLength(1);
    expect(new Set(out.map((r) => r.id)).size).toBe(out.length);
  });
  it('maps points to levels', () => {
    expect(levelFor(0).current.name).toBe('Starter');
    expect(levelFor(100)).toMatchObject({ current: { name: 'Explorer' }, toNext: 200, progress: 0 });
    expect(levelFor(99999)).toMatchObject({ current: { name: 'Momentum Master' }, next: null, progress: 1 });
  });
});

describe('weekly missions and recap', () => {
  const week = weekKey(TODAY);
  it('tracks progress and status', () => {
    const list = [real('le-word'), real('cr-story', 1), real('le-word', 8)];
    expect(weeklyProgress(weeklyById('w-new')!, list, week)).toBe(1);
    expect(weeklyProgress(weeklyById('w-range')!, list, week)).toBe(2);
    expect(weeklyStatus(weeklyById('w-learn')!, [], list, week, week)).toBe('available');
    expect(weeklyStatus(weeklyById('w-learn')!, [{ weeklyId: 'w-learn', weekKey: week }], list, week, week)).toBe('joined');
  });
  it('shares only what was chosen', () => {
    const list = [real('le-word')];
    const recap = dailyRecap(TODAY, list, rewardLedger({ completions: list, joinedWeekly: [], unlocked: {} }), {});
    expect(recap).toMatchObject({ points: 35, categories: ['learn'] });
    expect(recapLines(recap, 3, { missions: false, titles: false, points: true, streak: false, achievements: false })).toEqual(['35 points']);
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
    expect(planNotifications(defaultNotificationPrefs(), { hasCircles: true })).toEqual([]);
    expect(planNotifications({ ...defaultNotificationPrefs(), dailyDrop: true, circleWeekly: true }, { hasCircles: false })).toHaveLength(1);
    const custom = [{ id: 'custom-a', title: 'Herbs', frequency: 'weekdays', reminderTime: '17:30' }];
    expect(planNotifications(defaultNotificationPrefs(), { hasCircles: false, custom })).toHaveLength(5);
  });
  it('merges a first sync and then lets the newer side win', () => {
    const base = { rest: emptyRest(), custom: [], joinedWeekly: [], showcase: [], interests: [], timePref: 'flexible' as const, active: [], drops: [], dismissed: [], feedback: {} };
    const local = { ...base, saved: ['a'], updatedAt: 1 };
    const remote = { ...base, saved: ['b'], updatedAt: 2 };
    expect(mergeState(local, remote, false).saved).toEqual(['b', 'a']);
    expect(mergeState(local, remote, true).saved).toEqual(['b']);
    expect(mergeState({ ...local, updatedAt: 3 }, remote, true).saved).toEqual(['a']);
  });
});

describe('server record', () => {
  it('never accepts a backdated rest day or break, and keeps recorded ones', () => {
    const old = addDays(TODAY, -10);
    const accepted = acceptRest(null, { history: [{ from: old, weekdays: [1, 2, 3] }], dates: [old, TODAY], breaks: [{ from: old, to: TODAY }] }, TODAY);
    expect(accepted).toEqual({ history: [], dates: [TODAY], breaks: [] });
    const recorded = { history: [], dates: [old], breaks: [{ from: old, to: addDays(old, 2) }] };
    expect(acceptRest(recorded, { history: [], dates: [], breaks: [] }, TODAY)).toEqual(recorded);
  });
  it('caps what a device can claim', () => {
    const claimed = { history: [{ from: TODAY, weekdays: [0, 1, 2, 3, 4, 5, 6] }], dates: [], breaks: [{ from: TODAY, to: addDays(TODAY, 300) }] };
    const out = acceptRest(null, claimed, TODAY);
    expect(out.history[0]!.weekdays).toHaveLength(3);
    expect(out.breaks).toEqual([{ from: TODAY, to: addDays(TODAY, 13) }]);
  });
  it('is the same however many times it runs, in any order', () => {
    const list = [real('le-word'), real('cr-story', 1), real('fo-five', 2)];
    const run = (completions: Completion[]) => serverRecord({ completions, joinedWeekly: [], unlocked: {}, rest: emptyRest(), today: TODAY });
    expect(run(list)).toEqual(run([...list].reverse()));
    expect(run(list).stats).toMatchObject({ points: 95, current: 3, total: 3 });
  });
});

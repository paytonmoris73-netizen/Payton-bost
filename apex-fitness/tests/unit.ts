import assert from "node:assert/strict";
import { exportBackup, parseBackup } from "../src/backup";
import { COMM_CHALLENGES, challengeProgress, samplePosts } from "../src/community";
import { EXERCISE_LIBRARY, WORKOUTS } from "../src/data";
import { EXERCISE_INFO } from "../src/exerciseInfo";
import { dailyChallenges, dayNumber, levelInfo, longestStreak, weeklyChallenge, weeklyRecap } from "../src/gamify";
import { alternativesFor, canDo, findExercise, generateWorkout, parseIntent } from "../src/lunarAi";

let n = 0;
const t = (name: string, fn: () => void) => {
  fn();
  n++;
  console.log("ok -", name);
};

t("every exercise in a workout has a library entry and a written guide", () => {
  const lib = new Set(EXERCISE_LIBRARY.map((e) => e.name));
  for (const w of WORKOUTS) for (const e of w.exercises) {
    assert.ok(lib.has(e.name), `library missing ${e.name}`);
    assert.ok(EXERCISE_INFO[e.name], `guide missing ${e.name}`);
  }
  for (const e of EXERCISE_LIBRARY) assert.ok(EXERCISE_INFO[e.name], `guide missing ${e.name}`);
});

t("day numbers are consecutive and time-zone independent", () => {
  assert.equal(dayNumber("2026-03-02") - dayNumber("2026-03-01"), 1);
  assert.equal(dayNumber("2026-03-29") - dayNumber("2026-03-28"), 1); // DST weekend
  assert.equal(dayNumber("1970-01-01"), 0);
  assert.equal(new Date(Date.UTC(1970, 0, 5)).getUTCDay(), 1); // Monday
  // weeks run Monday to Sunday: Sunday and the next Monday fall in different weeks
  const wk = (k: string) => Math.floor((dayNumber(k) + 3) / 7);
  assert.equal(wk("2026-11-30"), wk("2026-11-29") + 1); // Mon 30 Nov vs Sun 29 Nov
  assert.equal(wk("2026-11-29"), wk("2026-11-23")); // Sun 29 vs Mon 23
});

t("levels grow monotonically with xp", () => {
  assert.equal(levelInfo(0).level, 1);
  assert.equal(levelInfo(249).level, 1);
  assert.equal(levelInfo(250).level, 2);
  assert.equal(levelInfo(1000).level, 3);
  assert.ok(levelInfo(999999).title.length > 0);
  for (const xp of [0, 100, 250, 5000]) {
    const l = levelInfo(xp);
    assert.ok(l.pct >= 0 && l.pct <= 100 && l.into >= 0 && l.into < l.need);
  }
});

t("longest streak handles gaps, duplicates and month boundaries", () => {
  assert.equal(longestStreak([]), 0);
  assert.equal(longestStreak(["2026-01-30", "2026-01-31", "2026-02-01", "2026-02-01", "2026-02-05"]), 3);
});

t("challenges are stable per day and keyed uniquely", () => {
  const a = dailyChallenges("2026-05-04");
  assert.equal(a.length, 3);
  assert.equal(new Set(a.map((x) => x.key)).size, 3);
  assert.deepEqual(a.map((x) => x.key), dailyChallenges("2026-05-04").map((x) => x.key));
  assert.notEqual(weeklyChallenge("2026-05-04").key, weeklyChallenge("2026-05-11").key);
  assert.equal(weeklyChallenge("2026-05-04").key, weeklyChallenge("2026-05-10").key);
});

t("weekly recap copes with no data", () => {
  assert.ok(weeklyRecap([], []).length >= 1);
});

t("generated routines respect equipment, time and have valid prescriptions", () => {
  for (const equipment of ["none", "dumbbells", "gym"] as const)
    for (const focus of ["Full body", "Upper body", "Lower body", "Core", "Cardio"] as const)
      for (const level of ["Beginner", "Intermediate", "Advanced"] as const)
        for (const minutes of [10, 20, 30, 45, 60]) {
          const w = generateWorkout({ minutes, focus, level, equipment });
          assert.ok(w, `no routine for ${equipment}/${focus}/${level}/${minutes}`);
          assert.ok(w.exercises.length >= 2, "too few exercises");
          assert.equal(new Set(w.exercises.map((e) => e.name)).size, w.exercises.length, "duplicate exercise");
          for (const e of w.exercises) {
            assert.ok(canDo(e.name, equipment), `${e.name} needs more than ${equipment}`);
            assert.ok(Boolean(e.reps) !== Boolean(e.seconds), "exactly one of reps/seconds");
            assert.ok(e.sets >= 1 && e.rest >= 0);
          }
          assert.ok(w.minutes >= 5 && w.minutes <= minutes * 1.3 + 2, `time ${w.minutes} vs ${minutes}`);
        }
});

t("exercise lookup and intents", () => {
  assert.equal(findExercise("how do i do push-ups?"), "Push-Ups");
  assert.equal(findExercise("pullups are hard"), "Pull-Ups");
  assert.equal(findExercise("what should I eat"), null);
  assert.deepEqual(parseIntent("How do I do a deadlift?"), { kind: "explain", exercise: "Deadlift" });
  assert.equal(parseIntent("easier version of pull-ups")?.kind, "alternatives");
  assert.equal(parseIntent("I can't do burpees")?.kind, "alternatives");
  const g = parseIntent("build me a 25 minute dumbbell upper body workout");
  assert.ok(g?.kind === "generate" && g.req.minutes === 25 && g.req.equipment === "dumbbells" && g.req.focus === "Upper body");
  const home = parseIntent("make a beginner workout at home");
  assert.ok(home?.kind === "generate" && home.req.equipment === "none" && home.req.level === "Beginner");
  assert.equal(parseIntent("what should I train today?"), null);
  assert.equal(parseIntent("How's my nutrition looking?"), null);
});

t("alternatives never include the exercise itself", () => {
  for (const e of EXERCISE_LIBRARY) assert.ok(!alternativesFor(e.name).similar.includes(e.name));
});

t("community sample data is consistent", () => {
  const posts = samplePosts("2026-11-30");
  assert.equal(new Set(posts.map((p) => p.id)).size, posts.length);
  assert.ok(posts.every((p) => /^\d{4}-\d{2}-\d{2}$/.test(p.date)));
  const c = COMM_CHALLENGES[0];
  const pr = challengeProgress(c, "2026-11-24", [{ date: "2026-11-24", minutes: 40 }, { date: "2026-11-30", minutes: 30 }, { date: "2026-12-01", minutes: 99 }], "2026-11-30");
  assert.equal(pr.value, 70);
  assert.equal(pr.end, "2026-11-30");
  assert.equal(pr.ended, false);
  assert.equal(pr.daysLeft, 1);
  assert.equal(challengeProgress(c, "2026-11-24", [], "2026-12-01").ended, true);
});

t("backup round-trips every field and rejects bad data", () => {
  const state = {
    name: "Test", subscription: null, payments: [], calorieGoal: 2500, proteinGoal: 150, carbGoal: 280, fatGoal: 70, dailyActiveGoal: 45,
    logs: [{ id: "a", workoutId: "x", name: "X", date: "2026-11-30", minutes: 30, calories: 200, lifts: [{ exercise: "Bench Press", weight: 135, reps: 8 }] }],
    meals: [], measurements: [], water: { "2026-11-30": 3 }, customWorkouts: [], trainingPlan: null, nutritionPlan: null, challenges: {},
    journal: [{ id: "j", date: "2026-11-30", mood: 4, energy: 3, rested: 5, note: "ok", sleepHours: 7.5 }],
    claimed: ["d:2026-11-30:move20"], bonusXp: 30, seenAchievements: ["first-session"], lastLevelSeen: 2, theme: "tide" as const, textScale: "large" as const,
    reduceMotion: true, haptics: false, voice: true, widgetOrder: ["rings", "motivation", "challenges", "week", "upcoming", "recent"] as never, hiddenWidgets: ["week"] as never,
    friends: ["maya"], likes: ["s0"], comments: { s0: [{ id: "c", text: "nice", date: "2026-11-30" }] },
    myPosts: [{ id: "p", author: "me", date: "2026-11-30", text: "", workout: { name: "X", minutes: 30, calories: 200 }, logId: "a" }],
    joinedGroups: ["early"], myGroups: [{ id: "g", name: "Mine", blurb: "" }], commChallenges: { "c-minutes": "2026-11-30" },
  };
  const back = parseBackup(exportBackup(state));
  assert.deepEqual(back, state);
  // an older backup (none of the new fields) still loads, with defaults
  const old = JSON.parse(exportBackup(state));
  for (const k of ["journal", "friends", "theme", "widgetOrder", "myPosts", "comments"]) delete old.data[k];
  const parsed = parseBackup(JSON.stringify(old));
  assert.equal(parsed.theme, "moon");
  assert.equal(parsed.widgetOrder.length, 6);
  assert.deepEqual(parsed.journal, []);
  // hostile input
  const bad = JSON.parse(exportBackup(state));
  bad.data.journal[0].mood = 99;
  assert.throws(() => parseBackup(JSON.stringify(bad)));
  const bad2 = JSON.parse(exportBackup(state));
  bad2.data.myPosts[0].date = "yesterday";
  assert.throws(() => parseBackup(JSON.stringify(bad2)));
  assert.throws(() => parseBackup("{"));
});

console.log(`\n${n} groups passed`);

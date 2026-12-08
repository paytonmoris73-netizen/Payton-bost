import assert from "node:assert";
import { xpForLevel, levelFromXp, computeStreak, ACHIEVEMENTS } from "../src/gamify";

assert.strictEqual(levelFromXp(0).level, 1, "0 xp is level 1");
const lvl1Cost = xpForLevel(1);
const atLevel2 = levelFromXp(lvl1Cost);
assert.strictEqual(atLevel2.level, 2, "exactly enough xp reaches the next level");
assert.strictEqual(atLevel2.into, 0, "no leftover xp right at the level boundary");

const DAY = 86_400_000;
const now = Date.UTC(2026, 0, 10, 12); // noon UTC
const threeInARow = [now, now - DAY, now - 2 * DAY];
assert.strictEqual(computeStreak(threeInARow, now), 3, "three consecutive active days = streak of 3");

const brokenYesterday = [now, now - 3 * DAY];
assert.strictEqual(computeStreak(brokenYesterday, now), 1, "a gap before yesterday breaks the streak back to just today");

const notYetToday = [now - DAY, now - 2 * DAY];
assert.strictEqual(computeStreak(notYetToday, now), 2, "streak still counts if yesterday was active even if today isn't logged yet");

assert.strictEqual(computeStreak([], now), 0, "no activity is a streak of 0");

// Achievement defs are well-formed and their checks are pure booleans.
const emptyStats = { quizzesCompleted: 0, questionsAnswered: 0, cardsReviewed: 0, streak: 0, topicsMastered: 0, focusMinutes: 0, notesCreated: 0 };
for (const a of ACHIEVEMENTS) {
  assert.strictEqual(typeof a.check(emptyStats), "boolean", `${a.id} check() returns a boolean`);
  assert.strictEqual(a.check(emptyStats), false, `${a.id} is locked with zero stats`);
}
assert.ok(ACHIEVEMENTS.find((a) => a.id === "streak-7")!.check({ ...emptyStats, streak: 7 }), "7-day streak achievement unlocks at streak 7");

console.log("gamify.test.ts passed");

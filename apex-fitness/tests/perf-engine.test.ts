// Unit tests for the adaptive-quality controller (pure logic, no browser).
// Run: node --experimental-strip-types tests/perf-engine.test.ts   (Node 22.6+)
import assert from "node:assert/strict";
import { decide, DOWN_AFTER, FAILED_PROMOTION_MS, initialTier, newCtl, summarize, UP_AFTER, UP_COOLDOWN_MS, type Ctl, type Sample } from "../src/perf.ts";

const bad: Sample = { p95: 60, jank: 0.4 };
const good: Sample = { p95: 17, jank: 0.01 };
const mid: Sample = { p95: 28, jank: 0.1 }; // neither bad nor good
let t = 0;
const feed = (c: Ctl, s: Sample, n: number, step = 2000) => {
  for (let i = 0; i < n; i++) c = decide(c, s, (t += step));
  return c;
};

// initial guess: unknown device is balanced, strong signals move it
assert.equal(initialTier({}), "balanced");
assert.equal(initialTier({ cores: 4, memoryGb: 4 }), "balanced");
assert.equal(initialTier({ cores: 12, memoryGb: 8 }), "high");
assert.equal(initialTier({ cores: 2, memoryGb: 2 }), "performance");
assert.equal(initialTier({ cores: 8, saveData: true }), "balanced");
assert.equal(initialTier({ cores: 2, saveData: true }), "performance");

// a single bad window never changes the tier (hysteresis)
let c = newCtl("high", 0);
c = feed(c, bad, DOWN_AFTER - 1);
assert.equal(c.tier, "high");
// ...and a good window in between resets the streak
c = feed(c, good, 1);
c = feed(c, bad, DOWN_AFTER - 1);
assert.equal(c.tier, "high");

// sustained jank steps down one level at a time, never below performance
t = 0;
c = newCtl("high", 0);
c = feed(c, bad, DOWN_AFTER);
assert.equal(c.tier, "balanced");
c = feed(c, bad, DOWN_AFTER);
assert.equal(c.tier, "performance");
c = feed(c, bad, 10);
assert.equal(c.tier, "performance");

// promotion needs many good windows AND the cooldown; mid windows neither promote nor demote
t = 0;
c = newCtl("balanced", 0);
c = feed(c, good, UP_AFTER, 100); // lots of good windows, but only ~1s since the last change
assert.equal(c.tier, "balanced", "cooldown respected");
c = feed(c, good, 1, UP_COOLDOWN_MS);
assert.equal(c.tier, "high");
c = feed(c, mid, 20);
assert.equal(c.tier, "high");

// a promotion that is undone straight away lowers the ceiling: no flip-flopping
t = 0;
c = newCtl("balanced", 0);
c = feed(c, good, UP_AFTER, UP_COOLDOWN_MS);
assert.equal(c.tier, "high");
c = feed(c, bad, DOWN_AFTER, 500);
assert.equal(c.tier, "balanced");
assert.equal(c.ceiling, "balanced");
c = feed(c, good, UP_AFTER * 3, UP_COOLDOWN_MS);
assert.equal(c.tier, "balanced", "never retries a tier that failed");

// ...but a long-stable promotion that later degrades (e.g. battery saver) keeps the ceiling
t = 0;
c = newCtl("balanced", 0);
c = feed(c, good, UP_AFTER, UP_COOLDOWN_MS);
assert.equal(c.tier, "high");
c = feed(c, mid, 1, FAILED_PROMOTION_MS * 2);
c = feed(c, bad, DOWN_AFTER, FAILED_PROMOTION_MS);
assert.equal(c.tier, "balanced");
assert.equal(c.ceiling, "high");

// summarize: ignores tab-sleep outliers, needs enough frames
assert.equal(summarize(Array(10).fill(16)), null);
const s = summarize([...Array(60).fill(16.7), 900, 1200])!;
assert.ok(s.p95 < 20 && s.jank === 0, JSON.stringify(s));
const j = summarize([...Array(60).fill(16.7), ...Array(40).fill(45)])!;
assert.ok(j.jank > 0.3 && j.p95 >= 45);

console.log("perf-engine: all assertions passed");

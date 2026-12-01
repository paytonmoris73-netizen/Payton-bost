// Lunor performance + layout check. Drives a production preview build in Chromium with a seeded,
// realistically heavy history, under CPU throttling, and reports measured numbers.
//   BASE=http://127.0.0.1:4173 node tests/perf-check.cjs            (report only)
//   STRICT=1 node tests/perf-check.cjs                                (exit 1 when a budget is missed)
const { chromium } = require("playwright");
const BASE = process.env.BASE || "http://127.0.0.1:4173";
const STRICT = !!process.env.STRICT;
const THROTTLE = Number(process.env.THROTTLE || 4);

const seed = () => {
  const day = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const ids = ["upper-strength", "hiit-cardio", "lower-strength", "core-crusher"];
  const logs = Array.from({ length: 320 }, (_, i) => ({ id: "l" + i, workoutId: ids[i % 4], name: "Session " + i, date: day(Math.floor(i * 0.6)), minutes: 30 + (i % 25), calories: 200 + (i % 300), lifts: [{ exercise: "Bench Press", weight: 100 + (i % 40), reps: 8 }] }));
  const meals = Array.from({ length: 400 }, (_, i) => ({ id: "m" + i, name: "Meal " + i, date: day(Math.floor(i / 3)), calories: 400, protein: 30, carbs: 40, fat: 12 }));
  const measurements = Array.from({ length: 80 }, (_, i) => ({ date: day(200 - i * 2), weight: 180 - i * 0.1, bodyFat: 20 - i * 0.05, muscle: 60 + i * 0.05 }));
  const coachChat = Array.from({ length: 40 }, (_, i) => ({ id: "c" + i, role: i % 2 ? "assistant" : "user", content: "Message number " + i + " about training and recovery.", source: "local" }));
  if (localStorage.getItem("apex-fitness-v1")) return; // only seed a fresh profile (reloads keep real state)
  localStorage.setItem("apex-fitness-v1", JSON.stringify({ version: 2, state: { name: "Perf", onboarded: true, subscription: null, payments: [], calorieGoal: 2500, proteinGoal: 150, carbGoal: 280, fatGoal: 70, dailyActiveGoal: 45, logs, meals, measurements, coachChat, customWorkouts: [], water: {} } }));
};

(async () => {
  const browser = await chromium.launch();
  const results = []; let failed = 0;
  const rep = (ok, msg) => { if (!ok) failed++; results.push((ok ? "PASS " : "FAIL ") + msg); };
  const metrics = {};

  for (const [name, vp, mobile] of [["phone 390x844", { width: 390, height: 844 }, true], ["tablet 820x1180", { width: 820, height: 1180 }, true], ["laptop 1280x720", { width: 1280, height: 720 }, false], ["desktop 1920x1080", { width: 1920, height: 1080 }, false]]) {
    const ctx = await browser.newContext({ viewport: vp, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 });
    const p = await ctx.newPage(); const errs = [];
    let offline = false;
    p.on("pageerror", (e) => errs.push(e.message));
    p.on("console", (m) => m.type() === "error" && !offline && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
    p.on("response", (r) => r.status() >= 400 && !r.url().includes("/api/coach") && errs.push(r.status() + " " + r.url())); // /api/coach has no server in preview: expected
    await p.addInitScript(seed);
    await p.addInitScript(() => {
      window.__cls = 0; window.__long = []; window.__lt = 0;
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: "layout-shift", buffered: true });
      try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__long.push(e.duration); window.__lt += e.duration; } }).observe({ type: "longtask", buffered: true }); } catch {}
    });
    const t0 = Date.now();
    await p.goto(BASE + "/", { waitUntil: "load" });
    await p.waitForSelector("nav[aria-label=Main]");
    const ready = Date.now() - t0;
    await p.waitForTimeout(4500); // let idle preloading of the lazy screens finish, as it would in real use
    const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", { rate: THROTTLE });
    const heap = async () => { await cdp.send("HeapProfiler.collectGarbage").catch(() => {}); const m = await cdp.send("Performance.getMetrics"); return m.metrics.find((x) => x.name === "JSHeapUsedSize").value / 1048576; };
    await cdp.send("Performance.enable");

    const startMon = () => p.evaluate(() => { window.__m = { f: [], last: performance.now(), run: true }; const t = (n) => { const m = window.__m; m.f.push(n - m.last); m.last = n; if (m.run) requestAnimationFrame(t); }; requestAnimationFrame(t); });
    const stopMon = () => p.evaluate(() => { const m = window.__m; m.run = false; const f = m.f.slice(1).sort((a, b) => a - b); const q = (x) => +(f[Math.min(f.length - 1, Math.floor(f.length * x))] || 0).toFixed(1); return { n: f.length, p50: q(0.5), p95: q(0.95), worst: +(f[f.length - 1] || 0).toFixed(1), over50: f.filter((x) => x > 50).length }; });
    const take = async (fn, wait = 300) => { await startMon(); await fn(); await p.waitForTimeout(wait); return stopMon(); };
    const nav = (label) => p.locator(`nav[aria-label=Main] >> text="${label}"`).first();

    // 1) Rapid tab switching (30 switches, no waiting).
    const labels = ["Train", "Nutrition", "Coach", "Profile", "Today"];
    const hBefore = await heap();
    const tabs = await take(async () => { for (let i = 0; i < 30; i++) { await nav(labels[i % 5]).click({ noWaitAfter: true }); await p.waitForTimeout(40); } }, 600);
    // 2) Scroll the heaviest screen (Profile > progress with long history).
    await nav("Profile").click(); await p.waitForTimeout(500);
    const scroll = await take(() => p.evaluate(async () => { const h = document.documentElement.scrollHeight - innerHeight; const s = performance.now(); await new Promise((r) => { const st = () => { const k = Math.min(1, (performance.now() - s) / 2000); scrollTo(0, h * k); k < 1 ? requestAnimationFrame(st) : r(); }; st(); }); }), 100);
    // 3) Filter switching on Train.
    await nav("Train").click(); await p.waitForTimeout(400);
    const filt = await take(async () => { for (const f of ["Strength", "Cardio", "Mobility", "For You", "Strength", "For You"]) { await p.locator(`button.chip:has-text("${f}")`).first().click(); await p.waitForTimeout(60); } }, 300);
    // 4) Open the workout player and let the timer run.
    await nav("Today").click(); await p.waitForTimeout(400);
    await p.locator("button:has-text('Begin session'), button:has-text('Train again')").first().click();
    await p.waitForSelector("[role=dialog][aria-label='Workout in progress']");
    const player = await take(async () => { await p.waitForTimeout(2500); }, 100);
    // pause responsiveness: time from click to aria-label flip
    const pauseMs = await p.evaluate(async () => { const b = document.querySelector("button[aria-label=Pause]"); const t = performance.now(); b.click(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return { ms: +(performance.now() - t).toFixed(1), flipped: !!document.querySelector("button[aria-label=Resume]") }; });
    await p.click("button[aria-label='End workout']").catch(() => {});
    await p.waitForTimeout(300);
    // dialogs: app may use window.confirm (baseline) or in-app dialog
    p.on("dialog", (d) => d.accept());
    await p.waitForTimeout(100);
    // 4b) Functional checks that the optimisations must not break.
    // - debounced persistence: a water tap must survive an immediate reload
    await nav("Nutrition").click(); await p.waitForTimeout(300);
    const before = await p.locator("text=/\\d+ \\/ 8 glasses/").first().innerText().catch(() => "");
    await p.click("button[aria-label='Add a glass']"); await p.reload(); await p.waitForSelector("nav[aria-label=Main]"); await p.waitForTimeout(500);
    await nav("Nutrition").click(); await p.waitForTimeout(300);
    const after = await p.locator("text=/\\d+ \\/ 8 glasses/").first().innerText().catch(() => "");
    rep(before !== "" && after !== before, `${name}: change saved immediately survives reload (${before} -> ${after})`);
    // - scroll position restored when returning to a tab
    await nav("Profile").click(); await p.waitForTimeout(400);
    const maxY = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight); const want = Math.min(700, maxY);
    await p.evaluate((y) => window.scrollTo(0, y), want); await p.waitForTimeout(200);
    await nav("Today").click(); await p.waitForTimeout(300);
    const topOther = await p.evaluate(() => scrollY);
    await nav("Profile").click(); await p.waitForTimeout(500);
    const restored = await p.evaluate(() => scrollY);
    rep(Math.abs(restored - want) < 5 && want > 200 && topOther < 50, `${name}: scroll restored per screen (wanted ${want}, other tab ${topOther}, back ${restored})`);
    // - in-app confirm replaces window.confirm and does not block the page
    let nativeDialog = false; p.once("dialog", (d) => { nativeDialog = true; d.dismiss(); });
    await nav("Coach").click(); await p.waitForTimeout(300);
    await p.fill("input[aria-label='Message your coach']", "How is my progress?"); await p.press("input[aria-label='Message your coach']", "Enter");
    await p.waitForSelector("text=Clear", { timeout: 8000 }); await p.click("button:has-text('Clear')");
    const dlg = await p.waitForSelector("[role=alertdialog]", { timeout: 2000 }).catch(() => null);
    rep(!!dlg && !nativeDialog, `${name}: in-app confirm dialog shown, no native dialog`);
    if (dlg) { await p.keyboard.press("Escape"); await p.waitForSelector("[role=alertdialog]", { state: "detached", timeout: 2000 }).catch(() => {}); }
    rep(!(await p.$("[role=alertdialog]")), `${name}: Escape closes dialog`);
    // - sheet: opens, traps focus, closes with Escape and returns focus
    await nav("Nutrition").click(); await p.waitForTimeout(300);
    await p.click("button:has-text('Log a meal')"); await p.waitForSelector("[role=dialog][aria-label='Add Meal']");
    for (let i = 0; i < 12; i++) await p.keyboard.press("Tab");
    const inside = await p.evaluate(() => !!document.activeElement.closest("[role=dialog]"));
    await p.keyboard.press("Escape"); await p.waitForSelector("[role=dialog][aria-label='Add Meal']", { state: "detached", timeout: 2000 }).catch(() => {});
    const gone = !(await p.$("[role=dialog][aria-label='Add Meal']"));
    const back = await p.evaluate(() => document.activeElement && document.activeElement.textContent.includes("Log a meal"));
    rep(inside && gone && back, `${name}: sheet traps focus (${inside}), closes (${gone}), restores focus (${back})`);
    // - quality tiers: performance removes every backdrop blur; identical layout in every tier
    const sig = async (q) => { await p.evaluate((q) => (document.documentElement.dataset.quality = q), q); await p.waitForTimeout(100); return p.evaluate(() => ({ blur: [...document.querySelectorAll("*")].filter((e) => { const b = getComputedStyle(e).backdropFilter; return b && b !== "none"; }).length, h: document.documentElement.scrollHeight })); };
    const [qh, qb, qp] = [await sig("high"), await sig("balanced"), await sig("performance")];
    rep(qp.blur === 0 && qh.h === qb.h && qb.h === qp.h, `${name}: tiers high/balanced/performance blur layers ${qh.blur}/${qb.blur}/${qp.blur}, same layout height ${qh.h}/${qb.h}/${qp.h}`);
    // - offline: app keeps working and Coach falls back locally
    offline = true; await ctx.setOffline(true); await nav("Coach").click(); await p.waitForTimeout(300);
    await p.fill("input[aria-label='Message your coach']", "What should I train today?"); await p.press("input[aria-label='Message your coach']", "Enter");
    const offOk = await p.waitForSelector("text=Offline coach", { timeout: 8000 }).then(() => true).catch(() => false);
    await ctx.setOffline(false); offline = false;
    rep(offOk, `${name}: offline chat degrades to offline coach`);
    // 5) Memory after repeated navigation.
    await p.evaluate(() => (window.__m = null));
    const hAfter = await heap();
    // 6) Layout + overflow
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const small = await p.evaluate(() => [...document.querySelectorAll("button, a, input")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.height < 32 || r.width < 32) && getComputedStyle(e).visibility !== "hidden"; }).length);
    const blur = await p.evaluate(() => [...document.querySelectorAll("*")].filter((e) => { const s = getComputedStyle(e); return s.backdropFilter && s.backdropFilter !== "none"; }).length);
    const page = await p.evaluate(() => ({ cls: +window.__cls.toFixed(4), longTasks: window.__long.length, longMs: Math.round(window.__lt), quality: document.documentElement.dataset.quality || "n/a" }));
    await p.screenshot({ path: `${process.env.SHOTS || "/tmp"}/lunor-${name.split(" ")[0]}.png` });

    metrics[name] = { ready, tabs, scroll, filt, player, pauseMs, heapMB: [+hBefore.toFixed(1), +hAfter.toFixed(1)], overflow, smallTargets: small, blurLayers: blur, ...page };
    rep(overflow <= 0, `${name}: no horizontal overflow (${overflow}px)`);
    rep(page.cls < 0.05, `${name}: layout shift ${page.cls}`);
    rep(errs.length === 0, `${name}: no console errors ${errs.slice(0, 2).join(" | ")}`);
    rep(tabs.over50 <= 3, `${name}: tab switching frames>50ms = ${tabs.over50} (p95 ${tabs.p95}ms, worst ${tabs.worst}ms)`);
    rep(scroll.p95 <= 34, `${name}: scroll p95 ${scroll.p95}ms (worst ${scroll.worst}ms)`);
    rep(pauseMs.flipped && pauseMs.ms < 100, `${name}: pause responds in ${pauseMs.ms}ms`);
    rep(hAfter - hBefore < 8, `${name}: heap growth after 30 tab switches + flows ${(hAfter - hBefore).toFixed(1)}MB`);
    await ctx.close();
  }
  { // reduced motion (OS setting): transitions/animations collapse, content still renders
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" }); const p = await ctx.newPage(); await p.addInitScript(seed);
    await p.goto(BASE + "/"); await p.waitForSelector("nav[aria-label=Main]");
    const r = await p.evaluate(() => { const c = document.querySelector(".card"); const cs = getComputedStyle(c.parentElement.closest("[class*=animate-fade-up]") || c); return { motion: document.documentElement.dataset.motion, dur: cs.animationDuration }; });
    rep(r.motion === "reduce" && parseFloat(r.dur) <= 0.001, `reduced motion: data-motion=${r.motion}, screen animation duration ${r.dur}`);
    await ctx.close();
  }
  console.log(JSON.stringify(metrics, null, 1));
  console.log("\n" + results.join("\n"));
  await browser.close();
  if (STRICT && failed) process.exit(1);
})();

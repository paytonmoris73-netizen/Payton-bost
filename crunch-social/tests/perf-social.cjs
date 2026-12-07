// Performance probe on a phone with 4x CPU throttling and a large feed (~230 items):
// scroll smoothness, tab switches, Shorts swipes, tap latency, layout shift and save cost.
// Run against `npm run build && npx vite preview --port 5176` (or BASE=...).
const { chromium } = require('playwright'); const path = require('path'); const S = path.join(__dirname, 'fixtures');
const BASE = process.env.BASE || 'http://127.0.0.1:5176'; const KEY = 'crunch-social-v1';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  const p = await ctx.newPage(); const errs = []; const res = []; const ok = (c, m) => res.push((c ? 'PASS ' : 'FAIL ') + m);
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (x) => { if (x.type() === 'error' && !/Failed to load resource/.test(x.text())) errs.push(x.text()); });
  await p.addInitScript(() => {
    window.__cls = 0; window.__long = [];
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push(e.duration); }).observe({ type: 'longtask', buffered: true });
    const set = Storage.prototype.setItem; window.__saves = [];
    Storage.prototype.setItem = function (k, v) { const t = performance.now(); set.call(this, k, v); if (k === 'crunch-social-v1') window.__saves.push({ ms: performance.now() - t, bytes: v.length }); };
  });
  // account + one real video and one real Short (their files get reused by the clones below)
  await p.goto(BASE + '/auth'); await p.click('text=Create account'); await p.fill('#n', 'Perf Tester'); await p.fill('#e', 'perf' + Date.now() + '@x.com'); await p.fill('#p', 'password123'); await p.fill('#y', '1990'); await p.check('input[type=checkbox]'); await p.click('button:has-text("Create account")'); await p.waitForTimeout(1500);
  for (const [kind, file] of [['video', 'bite-75s.webm'], ['short', 'bite-4s.webm']]) {
    await p.goto(BASE + '/create/' + kind); await p.waitForTimeout(600); await p.locator('label:has-text("food or cooking") input').check();
    await p.locator('input[type=file][aria-label="Choose video"]').setInputFiles(path.join(S, file)); await p.waitForTimeout(2500);
    await p.click('button:has-text("Next: Details")'); if (kind === 'video') await p.fill('input[placeholder^="e.g. Silky"]', 'Perf video'); await p.fill('textarea', 'Perf ' + kind + ' #perf');
    await p.click('button:has-text("Next: Recipe")'); await p.click('button:has-text("Next: Publish")'); await p.getByRole('button', { name: 'Publish', exact: true }).click(); await p.waitForTimeout(1500);
  }
  await p.evaluate((KEY) => {
    window.__crunchFlush && window.__crunchFlush(); const s = JSON.parse(localStorage.getItem(KEY)); const v = s.state.posts.find((x) => x.kind === 'video'); const sh = s.state.posts.find((x) => x.kind === 'short');
    const extra = []; const now = Date.now();
    for (let i = 0; i < 60; i++) extra.push({ ...v, id: 'pv' + i, title: 'Cooking video number ' + i, userId: 'c' + (1 + (i % 6)), at: new Date(now - i * 36e5).toISOString(), likes: i * 3, views: i * 20 });
    for (let i = 0; i < 60; i++) extra.push({ ...sh, id: 'ps' + i, text: 'Short ' + i + ' #quick', userId: 'c' + (1 + (i % 6)), at: new Date(now - i * 30e5).toISOString(), likes: i });
    for (let i = 0; i < 100; i++) extra.push({ id: 'pp' + i, kind: 'post', postType: i % 5 === 0 ? 'poll' : 'text', userId: 'c' + (1 + (i % 6)), userName: 'Creator ' + (i % 6), userEmoji: '🍳', text: 'Post ' + i + ' about weeknight cooking, garlic, butter and timing. #tips #perf', emoji: '🍳', hue: (i * 37) % 360, ingredients: ['Garlic', 'Butter'], likes: i, saves: 0, reposts: 0, createdAt: '1h', at: new Date(now - i * 25e5).toISOString(), comments: Array.from({ length: i % 7 }, (_, k) => ({ id: 'k' + i + '_' + k, userName: 'Fan ' + k, text: 'Nice ' + k, at: new Date(now - k * 6e4).toISOString(), likes: k })), poll: i % 5 === 0 ? { q: 'Which?', options: [{ id: 'a', text: 'A', votes: i }, { id: 'b', text: 'B', votes: 2 }] } : undefined });
    s.state.posts = [...extra, ...s.state.posts]; localStorage.setItem(KEY, JSON.stringify(s)); const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k !== KEY) o.call(this, k, v); };
  }, KEY);
  const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const reset = () => p.evaluate(() => { window.__cls = 0; window.__long = []; window.__saves = []; });
  const frames = async (fn, ms) => {
    await p.evaluate(() => { window.__f = []; window.__last = performance.now(); window.__run = true; const t = (x) => { window.__f.push(x - window.__last); window.__last = x; if (window.__run) requestAnimationFrame(t); }; requestAnimationFrame(t); });
    await fn(); await p.waitForTimeout(ms);
    return p.evaluate(() => { window.__run = false; const f = window.__f.slice(1).sort((a, b) => a - b); const L = window.__long; return { n: f.length, p95: +(f[Math.floor(f.length * 0.95)] ?? 0).toFixed(1), slow: f.filter((x) => x > 50).length, long: L.length, longMax: Math.round(Math.max(0, ...L)), cls: +window.__cls.toFixed(3), saves: window.__saves.length, saveMax: +Math.max(0, ...window.__saves.map((s) => s.ms)).toFixed(1), kb: Math.round(Math.max(0, ...window.__saves.map((s) => s.bytes)) / 1024) }; });
  };
  const report = (name, r) => console.log(name.padEnd(28), JSON.stringify(r));

  // cold load of Home
  await reset(); const t0 = Date.now(); await p.goto(BASE + '/'); await p.locator('main article, main a[href^="/watch/"]').first().waitFor(); const load = Date.now() - t0;
  report('home load ms', load); ok(load < 3000, `Home shows content in ${load} ms at 4x slower CPU`);
  await p.waitForTimeout(800); await reset();
  let r = await frames(async () => { for (let i = 0; i < 12; i++) { await p.mouse.wheel(0, 500); await p.waitForTimeout(140); } }, 600); report('home scroll', r);
  ok(r.p95 <= 34 && r.cls < 0.05, `Home scroll: p95 frame ${r.p95} ms, slow frames ${r.slow}, layout shift ${r.cls}`);
  ok(r.longMax < 200, `Home scroll: longest blocking task ${r.longMax} ms`);
  // tap latency on a like
  const like = p.locator('main button[aria-label^="Like"]').first(); await like.scrollIntoViewIfNeeded(); await reset();
  const tap = await p.evaluate(async () => { const btn = document.querySelector('main button[aria-label^="Like"]'); const t = performance.now(); btn.click(); await new Promise((res) => { const o = new MutationObserver(() => { if (btn.getAttribute('aria-pressed') === 'true') { o.disconnect(); res(); } }); o.observe(btn, { attributes: true }); setTimeout(res, 2000); }); return Math.round(performance.now() - t); });
  report('like tap ms', tap); ok(tap < 100, `Like responds in ${tap} ms`);
  r = await p.evaluate(() => ({ saves: window.__saves.length, saveMax: +Math.max(0, ...window.__saves.map((s) => s.ms)).toFixed(1), kb: Math.round(Math.max(0, ...window.__saves.map((s) => s.bytes)) / 1024) })); report('save after like', r);
  // tab switches
  for (const [tab, url] of [['Shorts', '/shorts'], ['Posts', '/posts'], ['You', '/you'], ['Home', '/']]) {
    await reset(); r = await frames(() => p.click(`nav[aria-label=Primary] >> text="${tab}"`), 1200); report('switch to ' + tab, r);
    ok(r.longMax < 250 && r.cls < 0.05, `Switch to ${tab}: longest task ${r.longMax} ms, slow frames ${r.slow}, layout shift ${r.cls}`);
    if (tab === 'Shorts') {
      for (let i = 0; i < 4; i++) { await reset(); r = await frames(() => p.evaluate(() => document.querySelector('.bites .snap-y').scrollBy({ top: innerHeight, behavior: 'smooth' })), 1100); report('shorts swipe ' + (i + 1), r); ok(r.p95 <= 34 && r.longMax < 200, `Shorts swipe ${i + 1}: p95 ${r.p95} ms, longest task ${r.longMax} ms, saves ${r.saves} (max ${r.saveMax} ms)`); }
      const mounted = await p.evaluate(() => document.querySelectorAll('.bite-slide video, .bite-slide img').length); ok(mounted <= 4, `only nearby Shorts keep media mounted (${mounted})`);
    }
    if (tab === 'Posts') { await reset(); r = await frames(async () => { for (let i = 0; i < 10; i++) { await p.mouse.wheel(0, 600); await p.waitForTimeout(140); } }, 600); report('posts scroll', r); ok(r.p95 <= 34 && r.longMax < 200, `Posts scroll: p95 ${r.p95} ms, longest task ${r.longMax} ms`); }
  }
  // watch page open + channel page
  const nav = async (url) => { await p.goto(BASE + url); await p.waitForTimeout(1500); return p.evaluate(() => ({ long: window.__long.length, longMax: Math.round(Math.max(0, ...window.__long)), cls: +window.__cls.toFixed(3) })); };
  r = await nav('/watch/pv3'); report('open watch', r); ok(r.cls < 0.05, `Watch page layout shift ${r.cls}`);
  r = await nav('/u/c1'); report('open channel', r); ok(r.cls < 0.05, `Channel page layout shift ${r.cls}`);
  await reset(); r = await frames(async () => { for (let i = 0; i < 8; i++) { await p.mouse.wheel(0, 600); await p.waitForTimeout(140); } }, 600); report('channel scroll', r); ok(r.p95 <= 34 && r.longMax < 200, `Channel scroll: p95 ${r.p95} ms, longest task ${r.longMax} ms`);
  const dom = await p.evaluate(() => document.querySelectorAll('*').length); report('channel DOM nodes', dom);
  ok(errs.length === 0, 'no errors ' + errs.slice(0, 3).join(' | '));
  console.log(res.join('\n')); if (res.some((x) => x.startsWith('FAIL'))) process.exitCode = 1; await b.close();
})();

// Every screen at 360 px and 412 px: page errors, horizontal overflow, broken images, and axe (serious/critical) issues.
// Needs `npm run dev` (port 5175) or BASE=...
const { chromium } = require('playwright'); const fs = require('fs'); const BASE = process.env.BASE || 'http://127.0.0.1:5175';
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const ROUTES = ['/', '/?chip=subs', '/?chip=videos', '/?chip=trending', '/?chip=communities', '/?chip=quick', '/shorts', '/posts', '/posts?f=poll', '/you', '/saved', '/saved?c=liked', '/history',
  '/search', '/search?q=pasta', '/notifications', '/notifications?tab=requests', '/messages', '/settings', '/analytics', '/create/post', '/create/short', '/create/video', '/create/drafts',
  '/u/c1', '/c/g-baking', '/p/s1', '/safety', '/terms', '/privacy', '/nope'];
(async () => {
  const b = await chromium.launch(); const out = []; let fails = 0;
  for (const width of [360, 412]) {
    const ctx = await b.newContext({ viewport: { width, height: 800 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (x) => { if (x.type() === 'error' && !/Failed to load resource/.test(x.text())) errs.push(x.text()); });
    await p.goto(BASE + '/auth'); await p.click('text=Create account'); await p.fill('#n', 'Sweep User'); await p.fill('#e', 'sw' + width + Date.now() + '@x.com'); await p.fill('#p', 'password123'); await p.fill('#y', '1990'); await p.check('input[type=checkbox]'); await p.click('button:has-text("Create account")'); await p.waitForTimeout(1500);
    const me = await p.evaluate(() => { window.__crunchFlush && window.__crunchFlush(); return JSON.parse(localStorage.getItem('crunch-social-v1')).state.session; });
    for (const r of [...ROUTES, '/u/' + me]) {
      errs.length = 0; await p.goto(BASE + r); await p.waitForTimeout(900);
      const res = await p.evaluate(async (axeSrc) => {
        const over = document.documentElement.scrollWidth - innerWidth;
        const wide = over > 1 ? [...document.querySelectorAll('body *')].filter((e) => { const b = e.getBoundingClientRect(); return b.right > innerWidth + 1 && b.width > 0 && !e.closest('.no-scrollbar,[class*="overflow-x"],.overflow-hidden'); }).slice(0, 3).map((e) => e.tagName + '.' + String(e.className).split(' ').slice(0, 3).join('.')) : [];
        const broken = [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.src && !i.src.startsWith('blob:')).length;
        eval(axeSrc); const ax = await window.axe.run(document, { resultTypes: ['violations'], rules: { 'color-contrast': { enabled: true } } });
        return { over, wide, broken, axe: ax.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id} x${v.nodes.length} (${v.nodes[0].target.join(' ')})`) };
      }, AXE);
      const bad = [res.over > 1 && `overflow ${res.over}px ${res.wide.join(', ')}`, res.broken && `${res.broken} broken images`, ...res.axe, ...errs.slice(0, 2).map((e) => 'error: ' + e.slice(0, 140))].filter(Boolean);
      if (bad.length) { fails++; out.push(`FAIL ${width}px ${r}: ${bad.join(' | ')}`); }
    }
    await ctx.close();
  }
  console.log(out.join('\n') || 'All screens clean'); console.log(`${fails} problem screen(s)`); if (fails) process.exitCode = 1; await b.close();
})();

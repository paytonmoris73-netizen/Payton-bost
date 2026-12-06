// Shorts on a phone: + opens the Create Center, rules gate, 60 s limit, publish, autoplay, Grab, survives reload, photo Short.
// Needs `npm run dev` (port 5175).
const { chromium } = require('playwright'); const S = require('path').join(__dirname, 'fixtures'); const BASE = process.env.BASE || 'http://127.0.0.1:5175';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; const res = []; const ok = (c, m) => res.push((c ? 'PASS ' : 'FAIL ') + m);
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (x) => { if (x.type() === 'error') errs.push(x.text()); });
  await p.goto(BASE + '/auth'); await p.click('text=Create account'); await p.fill('#n', 'Poster'); await p.fill('#e', 'po' + Date.now() + '@x.com'); await p.fill('#p', 'password123'); await p.fill('#y', '1990'); await p.check('input[type=checkbox]'); await p.click('button:has-text("Create account")'); await p.waitForTimeout(1500);
  ok(p.url().replace(BASE, '').startsWith('/'), 'signed in lands on the social home');
  await p.click('nav[aria-label=Primary] button[aria-label=Create]'); await p.waitForTimeout(500);
  ok(await p.locator('[role=dialog] >> text=Create a Short').first().isVisible(), '+ opens the Create Center');
  await p.click('[role=dialog] >> text=Create a Short'); await p.waitForTimeout(900);
  ok(p.url().includes('/create/short'), 'Create a Short opens the studio');
  const file = p.locator('input[type=file][aria-label="Choose video"]');
  ok(await file.isDisabled(), 'upload locked until the rules box is ticked');
  await p.locator('label:has-text("food or cooking") input').check();
  await file.setInputFiles(S + '/bite-75s.webm'); await p.waitForTimeout(1500);
  ok(await p.locator('text=/up to 60 seconds/').count() > 0, '75-second video rejected');
  await p.locator('button:has-text("Choose another")').click().catch(() => {});
  await file.setInputFiles(S + '/bite-4s.webm'); await p.waitForTimeout(2500);
  ok(await p.locator('text=/Video · 0:0/').isVisible(), 'video processed');
  await p.click('button:has-text("Next: Details")'); await p.fill('textarea', 'Quick garlic noodle toss, 4 seconds of chaos');
  await p.fill('input[aria-label="Tag ingredients"]', 'garl'); await p.locator('button:has-text("Garlic")').first().click();
  await p.click('button:has-text("Next: Recipe")'); await p.click('button:has-text("Next: Publish")'); await p.getByRole('button', { name: 'Publish', exact: true }).click(); await p.waitForTimeout(1800);
  const first = p.locator('.bite-slide').first();
  ok((await first.innerText()).includes('Quick garlic noodle toss'), 'new Short is first in the feed');
  ok(await first.locator('video').count() === 1, 'new Short plays as a video');
  await p.waitForTimeout(800);
  ok(await first.locator('video').evaluate((v) => !v.paused && v.currentTime > 0).catch(() => false), 'video autoplays (muted)');
  await first.locator('button[aria-label="Add its ingredients to my shopping list"]:visible').click(); await p.waitForTimeout(500);
  ok(await first.locator('.bite-rail:visible >> text=Added').isVisible(), 'Grab adds ingredients');
  await p.reload(); await p.waitForTimeout(1800);
  ok(await p.locator('.bite-slide').first().locator('video').count() === 1, 'video still there after reload');
  // photo Short
  await p.goto(BASE + '/create/short'); await p.waitForTimeout(800); await p.locator('label:has-text("food or cooking") input').check();
  await p.locator('input[type=file][aria-label="Choose video"]').setInputFiles(S + '/bite-photo.jpg'); await p.waitForTimeout(1500);
  await p.click('button:has-text("Next: Details")'); await p.fill('textarea', 'Cacio e pepe, finally silky');
  await p.click('button:has-text("Next: Recipe")'); await p.click('button:has-text("Next: Publish")'); await p.getByRole('button', { name: 'Publish', exact: true }).click(); await p.waitForTimeout(1800);
  ok((await p.locator('.bite-slide').first().innerText()).includes('finally silky') && await p.locator('.bite-slide').first().locator('img').count() === 1, 'photo Short posted with its photo');
  ok(errs.length === 0, 'no errors ' + errs.slice(0, 3).join(' | ')); console.log(res.join('\n')); if (res.some((r) => r.startsWith('FAIL'))) process.exitCode = 1; await b.close();
})();

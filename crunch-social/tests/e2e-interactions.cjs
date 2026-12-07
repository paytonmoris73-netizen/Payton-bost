// Opens and closes every sheet and menu on the main screens (phone): comments, share, save, ··· menu, description,
// recipe, reactions, stories, create sheet, messages. Checks each opens, closes, scroll is unlocked after, and no errors.
const { chromium } = require('playwright'); const path = require('path'); const S = path.join(__dirname, 'fixtures'); const BASE = process.env.BASE || 'http://127.0.0.1:5175';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; const res = []; const ok = (c, m) => res.push((c ? 'PASS ' : 'FAIL ') + m);
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (x) => { if (x.type() === 'error' && !/Failed to load resource/.test(x.text())) errs.push(x.text()); });
  const dialogs = () => p.locator('[role=dialog]').count();
  const unlocked = () => p.evaluate(() => getComputedStyle(document.documentElement).overflow !== 'hidden');
  const sheet = async (open, name, fullScreen) => { await open(); await p.waitForTimeout(450); const opened = (await dialogs()) > 0; await p.keyboard.press('Escape'); await p.waitForTimeout(450); ok(opened && (await dialogs()) === 0 && (fullScreen || (await unlocked())), `${name} opens and closes${fullScreen ? '' : ' and unlocks scrolling'}`); };
  await p.goto(BASE + '/auth'); await p.click('text=Create account'); await p.fill('#n', 'Tapper'); await p.fill('#e', 't' + Date.now() + '@x.com'); await p.fill('#p', 'password123'); await p.fill('#y', '1990'); await p.check('input[type=checkbox]'); await p.click('button:has-text("Create account")'); await p.waitForTimeout(1500);
  for (const [kind, file] of [['video', 'bite-75s.webm'], ['short', 'bite-4s.webm']]) {
    await p.goto(BASE + '/create/' + kind); await p.waitForTimeout(600); await p.locator('label:has-text("food or cooking") input').check();
    await p.locator('input[type=file][aria-label="Choose video"]').setInputFiles(path.join(S, file)); await p.waitForTimeout(2500);
    await p.click('button:has-text("Next: Details")'); if (kind === 'video') await p.fill('input[placeholder^="e.g. Silky"]', 'Tap test video'); await p.fill('textarea', 'Tap test ' + kind + ' #taps');
    await p.click('button:has-text("Next: Recipe")'); await p.click('button:has-text("Next: Publish")'); await p.getByRole('button', { name: 'Publish', exact: true }).click(); await p.waitForTimeout(1500);
  }
  // Home: post card menus
  await p.goto(BASE + '/'); await p.waitForTimeout(1200);
  const card = p.locator('main article').first();
  await sheet(() => card.locator('button[aria-label="Share"]').click(), 'Home post Share sheet');
  await sheet(() => card.locator('button[aria-label^="Save"]').click(), 'Home post Save sheet');
  await card.locator('button[aria-label="More options"]').click(); await p.waitForTimeout(300); ok(await p.locator('[role=menu]').isVisible(), 'post ··· menu opens'); await p.mouse.click(220, 28); await p.waitForTimeout(300); ok(await p.locator('[role=menu]').count() === 0, 'post ··· menu closes on outside tap');
  await card.locator('button[aria-label="More reactions"]').click(); await p.waitForTimeout(300); ok(await p.locator('[role=menu][aria-label=Reactions]').isVisible(), 'reaction picker opens');
  await p.locator('[role=menuitem][aria-label=Love]').first().click(); await p.waitForTimeout(300); ok(await card.locator('button[aria-pressed=true][aria-label^="Loved"]').count() === 1, 'Love reaction applied');
  await card.locator('button[aria-label="Dislike"]').click(); await p.waitForTimeout(300); ok(await card.locator('button[aria-label="Remove dislike"]').count() === 1 && await card.locator('button[aria-label^="Loved"]').count() === 0, 'dislike replaces the reaction');
  await p.click('.yt-chips >> text=Videos'); await p.waitForTimeout(800); ok(await p.locator('main a[href^="/watch/"]').count() > 0, 'Videos chip shows the uploaded video');
  // scrolling hides and restores the top bar
  await p.click('.yt-chips >> text=All'); await p.waitForTimeout(600); await p.mouse.wheel(0, 900); await p.waitForTimeout(500);
  const hidden = await p.evaluate(() => document.documentElement.hasAttribute('data-bar-hidden')); await p.mouse.wheel(0, -300); await p.waitForTimeout(500);
  ok(hidden && !(await p.evaluate(() => document.documentElement.hasAttribute('data-bar-hidden'))), 'top bar hides on scroll down and returns on scroll up');
  // Watch page sheets
  await p.goto(BASE + '/?chip=videos'); await p.waitForTimeout(800); await p.locator('main a[href^="/watch/"]').first().click(); await p.waitForTimeout(1500);
  await sheet(() => p.locator('button:has-text("...more")').click(), 'Watch description sheet');
  await sheet(() => p.locator('button:has-text("Comments")').first().click(), 'Watch comments sheet');
  await sheet(() => p.locator('main button:has-text("Share")').first().click(), 'Watch share sheet');
  await sheet(() => p.locator('main button:has-text("Save")').first().click(), 'Watch save sheet');
  await p.locator('button[aria-label="Back"]').click(); await p.waitForTimeout(800); ok(!p.url().includes('/watch/'), 'Back leaves the watch page');
  // Shorts sheets
  await p.goto(BASE + '/shorts'); await p.waitForTimeout(1500); const slide = p.locator('.bite-slide').first();
  await sheet(() => slide.locator('.bite-rail:visible button[aria-label="Comments"]').click(), 'Shorts comments sheet', true);
  await sheet(() => slide.locator('.bite-rail:visible button[aria-label="Share"]').click(), 'Shorts share sheet', true);
  await slide.locator('.bite-rail:visible button[aria-label="Dislike"]').click(); await p.waitForTimeout(300); ok(await slide.locator('.bite-rail:visible button[aria-label="Remove dislike"]').count() === 1, 'Shorts dislike toggles');
  // Create sheet, story, messages
  await p.goto(BASE + '/'); await p.waitForTimeout(800); await sheet(() => p.click('nav[aria-label=Primary] button[aria-label=Create]'), 'Create sheet');
  await p.goto(BASE + '/posts?story=new'); await p.waitForTimeout(600); await p.fill('#st-cap', 'Taps story'); await p.locator('[role=dialog] button:has-text("Share to story")').click(); await p.waitForTimeout(800);
  await p.locator('button[aria-label="View your story"]').click(); await p.waitForTimeout(700); ok(await p.locator('[role=dialog][aria-label$="story"]').isVisible(), 'story viewer opens');
  await p.keyboard.press('Escape'); await p.waitForTimeout(500); ok(await p.locator('[role=dialog][aria-label$="story"]').count() === 0 && await unlocked(), 'story viewer closes and unlocks scrolling');
  await p.goto(BASE + '/messages'); await p.click('button:has-text("New message")'); await p.locator('[role=dialog] button:has-text("Kenji Arai")').click(); await p.locator('[role=dialog] button:has-text("Chat")').click(); await p.waitForTimeout(400);
  await p.fill('input[aria-label=Message]', 'hello'); await p.click('button:has-text("Send")'); await p.waitForTimeout(300); ok(await p.locator('.rise-in:has-text("hello")').last().isVisible(), 'message sends');
  // You → every row navigates
  await p.goto(BASE + '/you'); await p.waitForTimeout(800);
  for (const label of ['Watch history', 'Drafts', 'Notifications', 'Settings', 'Safety Center']) { await p.goto(BASE + '/you'); await p.waitForTimeout(500); await p.click(`main a:has-text("${label}")`); await p.waitForTimeout(700); ok(!p.url().endsWith('/you'), `You → ${label} opens`); }
  ok(errs.length === 0, 'no errors ' + errs.slice(0, 3).join(' | '));
  console.log(res.join('\n')); if (res.some((r) => r.startsWith('FAIL'))) process.exitCode = 1; await b.close();
})();

// Crunch Social end to end: Shorts, long-form video, posts, comments, reactions, stories, follow requests,
// DMs with shared content, search, notifications, blocking, history and analytics. Needs `npm run dev -- --port 5199`.
const { chromium } = require('playwright'); const path = require('path'); const S = path.join(__dirname, 'fixtures'); const BASE = process.env.BASE || 'http://127.0.0.1:5175';
const SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(); const res = []; process.on('unhandledRejection', async (e) => { console.log(res.join('\n')); console.log('CRASH', e.message.split('\n')[0]); if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'crash.png') }).catch(() => {}); process.exit(1); }); const ok = (c, m) => res.push((c ? 'PASS ' : 'FAIL ') + m);
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); var p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (x) => { if (x.type() === 'error' && !/Failed to load resource|favicon/.test(x.text())) errs.push(x.text()); });
  const shot = async (n) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png') }); };
  const signUp = async (name, year = '1990') => {
    await p.goto(BASE + '/auth'); await p.click('text=Create account'); await p.fill('#n', name); await p.fill('#e', name.toLowerCase().replace(/\W/g, '') + Date.now() + '@x.com'); await p.fill('#p', 'password123'); await p.fill('#y', year); await p.check('input[type=checkbox]'); await p.click('button:has-text("Create account")'); await p.waitForTimeout(1500);
  };
  const logout = async () => { await p.evaluate(() => { const s = (window.__crunchFlush && window.__crunchFlush(), JSON.parse(localStorage.getItem('crunch-social-v1'))); s.state.session = null; window.__origSet = window.__origSet || Storage.prototype.setItem; window.__origSet.call(localStorage, 'crunch-social-v1', JSON.stringify(s)); Storage.prototype.setItem = function (k, v) { if (k !== 'crunch-social-v1') window.__origSet.call(this, k, v); }; }); };
  const dialog = () => p.locator('[role=dialog]').last();

  await signUp('Ava Cook');
  const ava = await p.evaluate(() => (window.__crunchFlush && window.__crunchFlush(), JSON.parse(localStorage.getItem('crunch-social-v1'))).state.session);
  await p.goto(BASE + '/'); await p.waitForTimeout(1200); await shot('01-social-home');
  ok(await p.locator('header >> a[aria-label="Crunch Social home"]').isVisible() && await p.locator('nav[aria-label=Primary] >> text=Posts').isVisible(), 'home loads with top bar and bottom tabs');
  ok(await p.locator('.yt-chips >> text=Communities').isVisible(), 'category chips present');
  ok(await p.locator('article').count() >= 3, 'For You feed has posts');

  // reactions + comments on a seeded post
  const card = p.locator('article').first();
  await card.locator('button[aria-label^="Like"]').first().click(); await p.waitForTimeout(300);
  ok(await card.locator('button[aria-pressed=true][aria-label^="Liked"]').count() === 1, 'like reaction toggles');
  await card.locator('button[aria-label="More reactions"]').click(); await card.locator('[role=menuitem][aria-label=Helpful]').click(); await p.waitForTimeout(300);
  ok(await card.locator('button[aria-label^="Helpfuld"]').count() === 1, 'reaction picker switches to Helpful');
  await card.locator('button[aria-label^="Comments"]').click(); await card.locator('input[aria-label="Add a comment"]').fill('Trying this tonight #weeknight'); await card.locator('button:has-text("Post")').last().click(); await p.waitForTimeout(400);
  ok(await card.locator('text=Trying this tonight').isVisible(), 'comment posted');
  await card.locator('button:has-text("Reply")').first().click(); await card.locator('input[aria-label="Write a reply"]').fill('Report back!'); await card.locator('button:has-text("Post")').last().click(); await p.waitForTimeout(400);
  ok(await card.locator('text=Report back!').isVisible(), 'reply posted under comment');

  // tabs
  for (const t of ['Subscriptions', 'Videos', 'Trending', 'Communities']) { await p.click(`.yt-chips >> text="${t}"`); await p.waitForTimeout(500); await shot('02-chip-' + t); }
  await p.click('.yt-chips >> text="Communities"'); await p.waitForTimeout(400);
  ok(await p.locator('text=Baking Club').isVisible(), 'communities listed');
  await p.locator('.card:has-text("Baking Club") button:has-text("Join")').click(); await p.waitForTimeout(300);
  ok(await p.locator('.card:has-text("Baking Club") button:has-text("Joined")').isVisible(), 'joined community');

  // create a Short with recipe
  await p.goto(BASE + '/create/short'); await p.waitForTimeout(800);
  await p.locator('label:has-text("food or cooking") input').check();
  await p.locator('input[type=file][aria-label="Choose video"]').setInputFiles(S + '/bite-75s.webm'); await p.waitForTimeout(2000);
  ok(await p.locator('text=/up to 60 seconds/').count() > 0, '75 s video rejected for a Short');
  await p.locator('button:has-text("Choose another")').click().catch(() => {});
  await p.locator('input[type=file][aria-label="Choose video"]').setInputFiles(S + '/bite-4s.webm'); await p.waitForTimeout(2500);
  ok(await p.locator('text=/Video · 0:0/').isVisible(), 'Short uploaded with duration');
  await shot('03-create-short');
  await p.click('button:has-text("Next: Details")');
  await p.fill('textarea', 'Garlic butter noodles in 15 minutes #quick #noodles');
  await p.fill('input[placeholder^="e.g. 3-ingredient"]', 'Garlic noodles!');
  await p.click('button:has-text("Next: Recipe")'); await p.click('[role=radiogroup] >> text="Write one"');
  await p.fill('input[placeholder="e.g. 15-minute garlic noodles"]', 'Garlic butter noodles');
  await p.locator('textarea').nth(0).fill('200 g noodles\n3 cloves garlic\n2 tbsp butter'); await p.locator('textarea').nth(1).fill('Boil noodles.\nFry garlic in butter.\nToss together.');
  await p.click('button:has-text("Next: Publish")'); await p.getByRole('button', { name: 'Publish', exact: true }).click(); await p.waitForTimeout(2000);
  ok(p.url().includes('/shorts?p='), 'publishing a Short opens it in Shorts');
  const first = p.locator('.bite-slide').first();
  ok((await first.innerText()).includes('Garlic butter noodles'), 'new Short first in feed');
  ok(await first.locator('text=Garlic noodles!').isVisible(), 'text overlay shown');
  await shot('04-shorts');
  await first.locator('button:has-text("View Recipe")').click(); await p.waitForTimeout(500);
  ok(await dialog().locator('text=3 cloves').isVisible().catch(() => false) || await dialog().locator('text=garlic').first().isVisible(), 'recipe panel opens over the Short');
  await dialog().locator('button:has-text("Save to cookbook")').click(); await p.waitForTimeout(300);
  ok(await dialog().locator('text=In your cookbook').isVisible(), 'recipe saved to cookbook');
  await shot('05-recipe-panel'); await p.keyboard.press('Escape'); await p.waitForTimeout(400);

  // long-form video
  await p.goto(BASE + '/create/video'); await p.waitForTimeout(800);
  await p.locator('label:has-text("food or cooking") input').check();
  await p.locator('input[type=file][aria-label="Choose video"]').setInputFiles(S + '/bite-75s.webm'); await p.waitForTimeout(3000);
  ok(await p.locator('text=/Video · 1:1/').isVisible(), 'long video accepted (75 s)');
  await p.click('button:has-text("Next: Details")');
  await p.fill('input[placeholder^="e.g. Silky carbonara"]', 'Weeknight noodle masterclass');
  await p.fill('textarea', 'Everything you need for great noodles.\n0:00 Intro\n0:30 Sauce\n1:00 Toss #noodles');
  await p.click('button:has-text("Next: Recipe & chapters")');
  ok(await p.locator('input[aria-label="Chapter 2 title"]').inputValue() === 'Sauce', 'chapters detected from description');
  await p.click('button:has-text("Next: Publish")'); await shot('06-create-video'); await p.getByRole('button', { name: 'Publish', exact: true }).click(); await p.waitForTimeout(2000);
  ok(p.url().includes('/watch/'), 'publishing opens the watch page');
  await p.waitForTimeout(1200); await shot('07-watch');
  ok(await p.locator('[role=region][aria-label^="Video player"]').isVisible(), 'player renders');
  await p.locator('button[aria-label="Play"]').click().catch(() => {}); await p.waitForTimeout(2500);
  const playing = await p.locator('video').first().evaluate((v) => !v.paused && v.currentTime > 0.5); ok(playing, 'video plays');
  await p.locator('button[aria-label^="Settings"]').click(); await p.locator('text=Playback speed').click(); await p.locator('[role=menuitemradio]:has-text("1.5×")').click();
  ok(await p.locator('video').first().evaluate((v) => v.playbackRate) === 1.5, 'playback speed changes');
  await p.keyboard.press('l'); await p.waitForTimeout(300);
  ok(await p.locator('video').first().evaluate((v) => v.currentTime > 9), 'keyboard skip +10s');
  await p.locator('button[aria-label^="Pause"]').click().catch(() => {});
  await p.goto(BASE + '/history'); await p.waitForTimeout(800);
  ok(await p.locator('text=Weeknight noodle masterclass').count() > 0, 'video in watch history');

  // post with poll + carousel
  await p.goto(BASE + '/create/post?type=poll'); await p.waitForTimeout(600);
  await p.fill('input[aria-label="Poll option 1"]', 'Spicy'); await p.fill('input[aria-label="Poll option 2"]', 'Mild');
  await p.click('button:has-text("Next: Details")'); await p.fill('input[placeholder^="e.g. Best pasta"]', 'How hot do you like your noodles?'); await p.fill('textarea', 'Settle it @margueritebakes #spicy');
  await p.click('button:has-text("Next: Recipe")'); await p.click('button:has-text("Next: Publish")'); await p.getByRole('button', { name: 'Publish', exact: true }).click(); await p.waitForTimeout(1200);
  ok(p.url().includes('/p/'), 'poll post published');
  await p.click('button[aria-pressed]:has-text("Spicy")'); await p.waitForTimeout(300);
  ok(await p.locator('text=100%').isVisible(), 'poll vote counted');
  await p.goto(BASE + '/create/post'); await p.waitForTimeout(600);
  await p.locator('label:has-text("food or cooking") input').check();
  await p.locator('input[type=file][aria-label="Add photos"]').setInputFiles([S + '/bite-photo.jpg', S + '/bite-photo.jpg']); await p.waitForTimeout(2500);
  ok(await p.locator('input[aria-label="Caption for photo 2"]').isVisible(), 'two photos uploaded for carousel');
  await p.click('button:has-text("Next: Details")'); await p.fill('textarea', 'Cacio e pepe, step by step'); await p.click('button:has-text("Next: Recipe")'); await p.click('button:has-text("Next: Publish")'); await p.getByRole('button', { name: 'Publish', exact: true }).click(); await p.waitForTimeout(1500);
  ok(await p.locator('[aria-roledescription=carousel]').isVisible() && await p.locator('text=1/2').isVisible(), 'carousel post renders with indicator');
  await shot('09-carousel');

  // story
  await p.goto(BASE + '/posts?story=new'); await p.waitForTimeout(600);
  await p.fill('#st-cap', 'Sunday prep day'); await dialog().locator('button[aria-label="Add 🔥 sticker"]').click();
  await dialog().locator('text=Add a poll').click(); await dialog().locator('input[aria-label="Poll question"]').fill('Soup or salad?');
  await dialog().locator('button:has-text("Share to story")').click(); await p.waitForTimeout(800);
  ok(await p.locator('button[aria-label="View your story"]').isVisible(), 'story posted');

  // second account: follow request to a private account, DM share, notifications
  await p.goto(BASE + '/settings'); await p.waitForTimeout(500); await p.locator('button[role=switch][aria-label^="Private account"]').click(); await p.waitForTimeout(300);
  await logout(); await signUp('Ben Baker');
  await p.goto(BASE + '/u/' + ava); await p.waitForTimeout(800);
  ok(await p.locator('text=This account is private').isVisible(), 'private profile locked for non-followers');
  await p.locator('button:has-text("Subscribe")').first().click(); await p.waitForTimeout(300);
  ok(await p.locator('button:has-text("Requested")').first().isVisible(), 'follow request sent');
  await p.goto(BASE + '/posts?story=' + ava); await p.waitForTimeout(800);
  ok(await p.locator('[role=dialog][aria-label$="story"]').count() === 0, "private account's story hidden from non-followers");
  await p.goto(BASE + '/search?q=%23noodles'); await p.waitForTimeout(800);
  ok(await p.locator('text=Garlic butter noodles').count() === 0, 'private account content hidden from search for non-followers');
  await p.goto(BASE + '/search?q=garlic'); await p.waitForTimeout(800); await shot('10-search');
  ok(await p.locator('h2:has-text("Ingredients")').isVisible(), 'search finds ingredients');
  const ben = await p.evaluate(() => (window.__crunchFlush && window.__crunchFlush(), JSON.parse(localStorage.getItem('crunch-social-v1'))).state.session);
  await p.goto(BASE + '/messages'); await p.click('button:has-text("New message")'); await dialog().locator('input[aria-label="Search people"]').fill('Ava'); await dialog().locator('button:has-text("Ava Cook")').click(); await dialog().locator('button:has-text("Chat")').click(); await p.waitForTimeout(400);
  await p.fill('input[aria-label=Message]', 'Hi Ava, love your noodles'); await p.click('button:has-text("Send")'); await p.waitForTimeout(300);
  ok(await p.locator('.rise-in:has-text("Hi Ava, love your noodles")').last().isVisible(), 'DM sent');

  // back as Ava: approve request, see message request, notifications
  await logout(); await p.evaluate((id) => { const s = (window.__crunchFlush && window.__crunchFlush(), JSON.parse(localStorage.getItem('crunch-social-v1'))); s.state.session = id; s.state.following = s.state.followingBy[id] ?? []; window.__origSet = window.__origSet || Storage.prototype.setItem; window.__origSet.call(localStorage, 'crunch-social-v1', JSON.stringify(s)); Storage.prototype.setItem = function (k, v) { if (k !== 'crunch-social-v1') window.__origSet.call(this, k, v); }; }, ava);
  await p.goto(BASE + '/notifications?tab=requests'); await p.waitForTimeout(800); await shot('11-requests');
  ok(await p.locator('text=Ben Baker').first().isVisible(), 'follow request visible to private account');
  await p.locator('button:has-text("Approve")').click(); await p.waitForTimeout(300);
  ok(await p.locator('text=Message requests').isVisible(), 'message request surfaced');
  await p.goto(BASE + '/messages?requests=1'); await p.waitForTimeout(500); await p.locator('button:has-text("Ben Baker")').first().click(); await p.waitForTimeout(300);
  ok(await p.locator('text=wants to message you').isVisible(), 'message request banner');
  await p.click('button:has-text("Accept")'); await p.fill('input[aria-label=Message]', 'Thanks Ben!'); await p.click('button:has-text("Send")'); await p.waitForTimeout(300);
  ok(await p.locator('.rise-in:has-text("Thanks Ben!")').last().isVisible(), 'reply after accepting');
  await p.goto(BASE + '/analytics'); await p.waitForTimeout(800); await shot('12-analytics');
  ok(await p.locator('text=Creator analytics').isVisible() && await p.locator('text=Profile visits').isVisible(), 'analytics dashboard');
  await p.goto(BASE + '/u/' + ava); await p.waitForTimeout(800); await shot('13-profile');
  ok(await p.locator('button:has-text("Edit channel")').isVisible(), 'own profile has edit');

  // Ben now follows Ava and sees her content; then blocks her
  await p.evaluate((id) => { const s = (window.__crunchFlush && window.__crunchFlush(), JSON.parse(localStorage.getItem('crunch-social-v1'))); s.state.followingBy[s.state.session] = s.state.following; s.state.session = id; s.state.following = s.state.followingBy[id] ?? []; window.__origSet = window.__origSet || Storage.prototype.setItem; window.__origSet.call(localStorage, 'crunch-social-v1', JSON.stringify(s)); Storage.prototype.setItem = function (k, v) { if (k !== 'crunch-social-v1') window.__origSet.call(this, k, v); }; }, ben);
  await p.goto(BASE + '/u/' + ava); await p.waitForTimeout(800);
  ok(await p.locator('text=This account is private').count() === 0, 'approved follower sees private profile');
  await p.goto(BASE + '/notifications'); await p.waitForTimeout(500);
  ok(await p.locator('text=accepted your follow request').isVisible(), 'requester notified of approval');

  // phone layout
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto(BASE + '/'); await p.waitForTimeout(1000); await shot('14-phone-social');
  await p.goto(BASE + '/shorts'); await p.waitForTimeout(1200); await shot('15-phone-shorts');
  ok(await p.locator('.bite-slide').count() > 0, 'phone Shorts');

  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 4).join(' | '));
  console.log(res.join('\n')); if (res.some((r) => r.startsWith('FAIL'))) process.exitCode = 1; await b.close();
})();

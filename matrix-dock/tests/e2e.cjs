// Clicks through the whole site in preview mode:  node tests/e2e.cjs [screenshot-dir]
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path'), { pathToFileURL } = require('node:url');
const shots = process.argv[2];

(async () => {
  const browser = await chromium.launch();
  for (const [name, viewport] of [['desktop', { width: 1200, height: 850 }], ['phone', { width: 360, height: 740 }]]) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: shots ? 2 : 1 });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource/.test(m.text()) && errors.push(m.text()));
    const click = s => page.click(s);
    const shot = async n => { if (shots) { await page.waitForTimeout(2600); await page.screenshot({ path: path.join(shots, `${name}-${n}.png`) }); } };
    const noOverflow = async () => {
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: sideways scroll`);
      const bad = await page.evaluate(() => {
        const n = document.querySelector('nav');
        if (!n) return '';
        const r = n.getBoundingClientRect(), phone = innerWidth <= 760;
        const inside = [...n.querySelectorAll('button, button > span:not(.badge)')].every(e => { const b = e.getBoundingClientRect(); return b.left >= r.left - .5 && b.right <= r.right + .5 && e.scrollWidth <= e.clientWidth + 1; });
        if (!inside) return 'menu does not fit';
        if (phone) return Math.abs(innerHeight - r.bottom) < 2 ? '' : 'menu not pinned to the bottom';
        return r.left === 0 && r.top > 0 ? '' : 'sidebar out of place';
      });
      assert.equal(bad, '', `${name}: ${bad}`);
    };
    const toast = t => page.locator('.toast', { hasText: t }).first().waitFor();
    const fill = (n, v) => page.fill(`#modal [name="${n}"]`, v);
    const ok = () => click('#modal .btn.primary');
    const tab = v => click(`nav [data-v="${v}"]`);
    const sub = v => click(`[data-do="sub"][data-v="${v}"]`);
    const points = v => page.waitForFunction(n => document.querySelector('.pill b').textContent === n, String(v));
    const signIn = async (user, pass) => {
      await page.fill('[name="username"]', user); await page.fill('[name="password"]', pass);
      const box = page.locator('[name="agreed"]');
      if (await box.count()) await box.check();
      await click('#authForm .primary'); await page.waitForSelector('nav [aria-current]');
    };
    const signOut = async () => { await click('header [data-do="account"]'); await click('[data-do="signout"]'); await page.waitForSelector('#authForm'); };

    await page.goto(pathToFileURL(path.join(__dirname, '..', 'index.html')).href);
    await page.waitForSelector('#authForm');
    await shot('1-signin'); await noOverflow();

    // the owner sets up first
    await click('[data-v="signup"]');
    await signIn('Boss', 'secret1');
    await click('header [data-do="account"]'); await click('[data-do="claim"]');
    await fill('code', '111111'); await ok(); await toast('Wrong code');
    await fill('code', '320195'); await ok();
    await page.getByRole('heading', { name: 'Owner dashboard' }).waitFor();
    await signOut();

    // a member joins and buys
    await click('[data-v="signup"]');
    await page.fill('[name="username"]', 'x'); await page.fill('[name="password"]', 'secret2');
    await click('#authForm .primary'); await page.getByText('Username must be').waitFor();
    await page.fill('[name="username"]', 'Member_1'); await page.fill('[name="password"]', 'secret2');
    await click('#authForm .primary'); await page.getByText('Please agree').waitFor();
    await click('#app [data-do="terms"]'); await page.getByText('15. Changes and questions').waitFor();
    await shot('terms');
    await click('#modal [data-do="close"]');
    await signIn('Member_1', 'secret2');
    await shot('2-shop'); await noOverflow();
    assert.equal(await page.locator('.plans .card').count(), 3);
    assert.equal(await page.locator('.treats .card').count(), 4);
    assert.equal(await page.locator('[data-do="buyPoints"]:not([disabled])').count(), 0);
    const prices = () => page.locator('.plans .price').allTextContents();
    assert.deepEqual(await prices(), ['$1/mo', '$1.50/mo', '$2.50/mo']);
    await click('[data-do="term"][data-v="year"]');
    assert.deepEqual(await prices(), ['$2/yr', '$2.25/yr', '$3/yr']);
    await click('[data-do="term"][data-v="month"]');
    assert.equal(await page.locator('.card.top').count(), 1);
    await click('[data-do="buy"][data-id="pro"]');
    assert.deepEqual(await page.locator('#modal option').allTextContents(), ['Cash', 'Chips', 'Smarties', 'Ice cream', 'Other']);
    await ok(); await toast('Sign the Terms');
    await fill('signature', 'member_1');
    await ok(); await toast('Tell us how');
    await page.selectOption('#modal select', 'Ice cream');
    await fill('proof', '<img src=x onerror=alert(1)>');
    assert.equal(await page.locator('#modal textarea').count(), 1, 'no optional box');
    await shot('3-confirm');
    await ok(); await toast('Sent!');
    await page.getByText('<img src=x onerror=alert(1)>').waitFor(); // shown as text, not run
    assert.equal(await page.locator('nav [data-v="owner"]').count(), 0, 'members get no dashboard');
    await noOverflow();
    await page.reload(); await page.waitForSelector('nav [aria-current]'); // stays signed in
    await signOut();

    // owner checks it, modifies, confirms
    await signIn('boss', 'secret1');
    await tab('owner');
    await page.getByText('<img src=x onerror=alert(1)>').waitFor();
    await shot('4-owner'); await noOverflow();
    await click('[data-do="modify"]'); await fill('message', 'see you at break'); await ok(); await toast('Updated');
    await click('[data-do="confirm"]'); await ok(); await toast('Confirmed');
    await page.getByText('All caught up.').waitFor();
    await page.getByText('Ice cream ×1').waitFor();
    await sub('members');
    await page.locator('.row', { hasText: 'Member_1' }).locator('[data-do="adjust"]').click();
    await fill('delta', '875'); await ok(); await toast('Points updated');
    await noOverflow();
    await signOut();

    // member: sees the plan, asks for a change, spends points
    await signIn('member_1', 'secret2');
    await points(1100);
    await tab('sites'); await page.getByRole('heading', { name: 'Sponsors' }).waitFor(); await noOverflow(); await shot('7-sites');
    assert.equal(await page.locator('main a[target="_blank"][rel*="noopener"]').count(), 2);
    await tab('mine'); await click('[data-do="ask"]'); await fill('message', 'pause it please'); await ok(); await toast('Sent to the owner');
    await shot('5-myplans'); await noOverflow();
    await tab('points'); await shot('6-points'); await noOverflow();
    await click('[data-do="code"]'); await fill('code', 'matrix25'); await ok(); await toast('+25 points');
    await points(1125);
    await tab('shop'); await click('[data-do="buyPoints"][data-id="standard"]'); await ok(); await toast('Standard unlocked!');
    await page.locator('.row', { hasText: 'Standard' }).locator('.status.active').waitFor(); // unlocked with no owner step
    await points(625);
    await tab('shop'); await page.locator('.treats').scrollIntoViewIfNeeded(); await shot('8-treats'); await noOverflow();
    assert.equal(await page.locator('.treats [data-do="buy"]').count(), 0, 'no paying money for snacks');
    await click('[data-do="buyPoints"][data-id="cookies"]'); await page.getByText('You signed the Terms').waitFor();
    await ok(); await toast('Cookies ordered!');
    await points(125);
    await tab('points'); await page.getByText('Next on').first().waitFor(); await noOverflow();
    await tab('shop'); await page.getByText('Unlocked until').first().waitFor();
    await signOut();

    await signIn('boss', 'secret1');
    await tab('owner');
    await page.setViewportSize({ width: 320, height: viewport.height }); await page.waitForTimeout(700); await noOverflow(); // six tabs on the smallest phone
    await page.setViewportSize(viewport); await page.waitForTimeout(700);
    await page.getByText('had 1125 pts when sent').waitFor();
    await page.getByRole('heading', { name: 'To hand over' }).waitFor();
    await click('[data-do="give"]'); await toast('Marked as given');
    await click('[data-do="manage"]');
    await page.selectOption('#modal select', 'paused'); await fill('note', 'Paused!'); await ok(); await toast('Plan updated');
    await sub('plans'); await page.locator('.status.paused').waitFor(); await noOverflow();
    await sub('members');
    await page.locator('.row', { hasText: 'Member_1' }).locator('[data-do="drop"]').click(); await ok(); await toast('Account deleted');
    await page.locator('.row', { hasText: 'Member_1' }).waitFor({ state: 'detached' });
    await sub('shop');
    await click('[data-do="item"][data-id="standard"]');
    await fill('price', ''); await ok(); await toast('Price (in cents)');
    await fill('price', '3'); await ok(); await toast('Saved');
    await page.getByText('$3/mo · $2/yr or 500 pts').waitFor();
    await sub('settings');
    await page.fill('[name="siteName"]', 'PAY DOCK'); await click('#settingsForm .primary'); await toast('Settings saved');
    await noOverflow();
    await signOut();
    await page.getByRole('heading', { name: 'PAY DOCK' }).waitFor();
    await page.fill('[name="username"]', 'boss'); await page.fill('[name="password"]', 'wrong99');
    await click('#authForm .primary'); await page.getByText('Wrong username or password').waitFor();
    assert.deepEqual(errors, [], `${name} console errors`);
    console.log(name + ': all passed');
    await page.close();
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });

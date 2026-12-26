// The site inside a locked-down frame (no native form submission, no storage),
// plus a built-in owner account:  node tests/sandbox.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..');

function ownerSeed(username, password) {
  const src = fs.readFileSync(path.join(root, 'backend.js'), 'utf8');
  const hash = new Function('return ' + src.match(/function hash\(s\) \{[\s\S]*?\n  \}/)[0])();
  const salt = require('node:crypto').randomBytes(12).toString('hex');
  return { username, salt, hash: hash(salt + password) };
}

(async () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
    .replace(/<link rel="stylesheet" href="style.css">/, () => '<style>' + fs.readFileSync(path.join(root, 'style.css'), 'utf8') + '</style>')
    .replace(/<script src="([\w.]+)"><\/script>/g, (_, f) => '<script>' + fs.readFileSync(path.join(root, f), 'utf8') +
      (f === 'config.js' ? 'window.DOCK_CONFIG.ownerSeed=' + JSON.stringify(ownerSeed('TestOwner', 'test-pass-1')) : '') + '</script>');
  const browser = await chromium.launch(), page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.setContent('<iframe sandbox="allow-scripts" style="width:1100px;height:800px"></iframe>');
  await page.$eval('iframe', (f, doc) => { f.srcdoc = doc; }, html);
  const f = page.frameLocator('iframe');
  await f.getByText('blocking storage').waitFor();
  await f.locator('[name="username"]').fill('testowner');
  await f.locator('[name="password"]').fill('test-pass-1');
  await f.locator('[name="password"]').press('Enter'); // Enter key signs in
  await f.getByRole('heading', { name: 'Owner dashboard' }).waitFor();
  await f.locator('[data-do="sub"][data-v="settings"]').click();
  await f.locator('#settingsForm .primary').click(); // page form
  await f.locator('.toast', { hasText: 'Settings saved' }).waitFor();
  await f.locator('[data-do="sub"][data-v="shop"]').click();
  await f.locator('[data-do="item"][data-id="pro"]').click();
  await f.locator('#modal [name="name"]').press('Enter'); // dialog form
  await f.locator('.toast', { hasText: 'Saved' }).last().waitFor();
  assert.deepEqual(errors, []);
  console.log('sandboxed frame: all passed');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });

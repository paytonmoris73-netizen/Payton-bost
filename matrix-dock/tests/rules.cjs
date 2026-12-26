// Same scenario against the preview backend, and (with --sql) against supabase.sql in a local Postgres.
//   node tests/rules.cjs
//   PSQL="psql -d docktest" node tests/rules.cjs --sql     (a fresh database already loaded with supabase.sql)
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), cp = require('node:child_process');
const root = path.join(__dirname, '..');

function previewCall() {
  const store = new Map();
  const ctx = {
    window: {}, crypto: require('node:crypto').webcrypto,
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'backend.js'), 'utf8'), ctx);
  return async (action, args, token) => JSON.parse(JSON.stringify(await ctx.window.DockBackend.call(action, JSON.parse(JSON.stringify(args || {})), token)));
}

function sqlCall() {
  const cmd = (process.env.PSQL || 'psql -d docktest').split(' ');
  const q = v => '$q$' + v + '$q$';
  return async (action, args, token) => {
    const sql = `set role anon; select public.dock_api(${q(action)}, ${q(token || '')}, ${q(JSON.stringify(args || {}))}::jsonb);`;
    const r = cp.spawnSync(cmd[0], [...cmd.slice(1), '-qtAX', '-v', 'ON_ERROR_STOP=1'], { input: sql, encoding: 'utf8' });
    if (r.status !== 0) throw new Error((r.stderr.match(/ERROR:\s+(.*)/) || [, r.stderr])[1]);
    const out = JSON.parse(r.stdout.trim());
    if (out.error) throw new Error(out.error);
    return out;
  };
}

async function run(call) {
  const rejects = (p, re) => assert.rejects(p, re);
  const boss = (await call('signup', { username: 'boss', password: 'secret1', agreed: true })).token;
  const kid = (await call('signup', { username: 'member', password: 'secret2', agreed: true })).token;
  const state = t => call('state', {}, t);
  await rejects(call('signup', { username: 'MEMBER', password: 'secret2', agreed: true }), /taken/);
  await rejects(call('signup', { username: '<b>', password: 'secret2', agreed: true }), /Username/);
  await rejects(call('signup', { username: 'shorty', password: '1', agreed: true }), /6-72/);
  await rejects(call('signup', { username: 'nobody', password: 'secret9' }), /Terms/);
  await rejects(call('login', { username: 'member', password: 'nope99' }), /Wrong/);
  assert.ok((await call('login', { username: 'Member', password: 'secret2' })).token);
  await rejects(state('bogus'), /sign in again/);

  await rejects(call('claim_owner', { code: '000000' }, boss), /Wrong code/);
  await call('claim_owner', { code: '320195' }, boss);
  await rejects(call('claim_owner', { code: '320195' }, kid), /already has an owner/);
  for (const a of ['edit_request', 'decide_request', 'update_plan', 'grant_plan', 'save_item', 'delete_item', 'save_settings', 'adjust_points', 'reset_password', 'delete_member'])
    await rejects(call(a, {}, kid), /Owner only/);

  let k = await state(kid);
  assert.equal(k.players.length, 0);
  assert.equal(k.settings.payMethods, 'Cash, Chips, Smarties, Ice cream, Other');
  assert.deepEqual(k.items.filter(i => i.category === 'plan').map(i => [i.name, i.price, i.priceYear, i.pointsPrice]), [['Standard', 100, 200, 500], ['Pro', 150, 225, 1000], ['Archer Matrix', 250, 300, 2000]]);
  const kidId = k.me.id;

  const money = (itemId, expectedCost, extra) => call('send_request', { itemId, kind: 'money', term: 'month', expectedCost, payMethod: 'Smarties', proof: 'lunch on Monday', message: 'blue please', signature: 'Member', ...extra }, kid);
  const points = (itemId, expectedCost) => call('send_request', { itemId, kind: 'points', expectedCost, signature: 'member' }, kid);
  await rejects(money('nothing', 100), /no longer available/);
  await rejects(money('standard', 1), /price changed/);
  await rejects(money('standard', 100, { payMethod: 'Gold' }), /how you paid/);
  await rejects(money('standard', 100, { proof: ' ' }), /how and when/);
  await rejects(money('standard', 100, { signature: '' }), /Sign the Terms/);
  await rejects(money('standard', 100, { signature: 'someone' }), /Sign the Terms/);
  assert.equal((await state(kid)).me.signedAt, null);
  await rejects(points('standard', 500), /Not enough/);
  await rejects(money('standard', 100, { term: 'week' }), /not sold/);
  await rejects(money('standard', 100, { term: 'year' }), /price changed/);

  // archer yearly: $3 x 100 points x 2 = 600
  await money('archer', 300, { term: 'year' });
  let r = (await state(boss)).requests[0];
  assert.deepEqual([r.username, r.payMethod, r.proof, r.message, r.points, r.balanceAt, r.status], ['member', 'Smarties', 'lunch on Monday', 'blue please', 600, 0, 'pending']);
  assert.equal((await state(kid)).me.points, 0, 'no points before the owner confirms');
  assert.equal((await state(kid)).plans.length, 0);

  assert.ok((await state(kid)).me.signedAt, 'signed with the first order');
  await call('edit_request', { id: r.id, itemId: 'pro', term: 'year', message: 'swapped to Pro' }, boss);
  await rejects(call('decide_request', { id: r.id, decision: 'confirm', expectedItemId: 'archer', expectedTerm: 'year' }, boss), /changed/);
  await call('decide_request', { id: r.id, decision: 'confirm', expectedItemId: 'pro', expectedTerm: 'year' }, boss);
  await rejects(call('decide_request', { id: r.id, decision: 'confirm', expectedItemId: 'pro', expectedTerm: 'year' }, boss), /already/);
  await rejects(call('cancel_request', { id: r.id }, kid), /no longer/);
  k = await state(kid);
  assert.equal(k.me.points, 337); // $2.25 x 100 x 1.5
  assert.ok(Date.parse(k.plans[0].endsAt) - Date.now() > 360 * 864e5, 'a year long');
  assert.deepEqual([k.plans[0].name, k.plans[0].status], ['Pro', 'active']);

  // managing a plan
  const planId = k.plans[0].id;
  await rejects(call('message_plan', { id: planId, message: 'x' }, boss), /not found/);
  await call('message_plan', { id: planId, message: 'please pause it' }, kid);
  assert.equal((await state(boss)).plans[0].userMsg, 'please pause it');
  await rejects(call('update_plan', { id: planId, status: 'gone' }, boss), /status/);
  await call('update_plan', { id: planId, status: 'paused', note: 'paused for you', handled: true }, boss);
  k = await state(kid);
  assert.deepEqual([k.plans[0].status, k.plans[0].ownerNote, k.plans[0].userMsg], ['paused', 'paused for you', '']);

  // buying with points
  await call('adjust_points', { userId: kidId, delta: 263, reason: 'bonus' }, boss);
  await rejects(points('pro', 1000), /Not enough/);
  await points('standard', 500);
  k = await state(kid);
  assert.equal(k.me.points, 100, 'points are spent and nothing is earned');
  r = k.requests.find(x => x.kind === 'points');
  assert.deepEqual([r.status, r.points, r.price, r.balanceAt], ['confirmed', 500, 0, 600]);
  assert.deepEqual(k.plans.filter(p => p.requestId === r.id).map(p => [p.name, p.status]), [['Standard', 'active']], 'unlocked at once');
  await rejects(call('cancel_request', { id: r.id }, kid), /no longer/);
  await rejects(call('decide_request', { id: r.id, decision: 'confirm', expectedItemId: 'standard', expectedTerm: 'month' }, boss), /already/);
  await rejects(points('standard', 500), /Not enough/);
  await call('decide_request', { id: r.id, decision: 'refund' }, boss);
  k = await state(kid);
  assert.equal(k.me.points, 600);
  assert.equal(k.plans.find(p => p.requestId === r.id).status, 'ended');
  await rejects(call('message_plan', { id: k.plans.find(p => p.requestId === r.id).id, message: 'x' }, kid), /ended/);

  // refunding a snack purchase takes its points back
  const first = k.requests.find(x => x.kind === 'money' && x.status === 'confirmed');
  await call('decide_request', { id: first.id, decision: 'refund' }, boss);
  assert.equal((await state(kid)).me.points, 263);
  await rejects(call('decide_request', { id: first.id, decision: 'refund' }, boss), /Only confirmed/);

  for (let i = 0; i < 5; i++) await money('standard', 100);
  await rejects(money('standard', 100), /5 requests/);
  // a full queue of payments does not block unlocking with points
  await points('standard', 500).catch(e => assert.match(e.message, /Not enough/));

  await rejects(call('adjust_points', { userId: kidId, delta: '' }, boss), /Points/);
  await call('adjust_points', { userId: kidId, delta: -5000 }, boss);
  assert.equal((await state(kid)).me.points, 0, 'never goes below zero');

  await rejects(call('grant_plan', { userId: kidId, itemId: 'archer' }, boss), /month or year/);
  await call('grant_plan', { userId: kidId, itemId: 'archer', term: 'month' }, boss);
  await call('grant_plan', { userId: kidId, itemId: 'archer', term: 'month' }, boss);
  const ends = (await state(kid)).plans.filter(p => p.name === 'Archer Matrix').map(p => Date.parse(p.endsAt)).sort();
  assert.ok(ends.at(-1) - ends.at(-2) > 27 * 864e5, 'buying again adds time on top');
  assert.ok((await state(kid)).plans.some(p => p.name === 'Archer Matrix' && p.status === 'active'));

  const settings = (await state(boss)).settings;
  await rejects(call('save_settings', { settings: { ...settings, mult: { ...settings.mult, pro: '' } } }, boss), /Multipliers/);
  await rejects(call('save_settings', { settings: { ...settings, payMethods: ' , ' } }, boss), /way to pay/);
  await call('save_settings', { settings: { ...settings, payMethods: ' Chips ,, Gum ', expiryDays: 30, shopOpen: false } }, boss);
  assert.equal((await state(kid)).settings.payMethods, 'Chips, Gum');
  await call('adjust_points', { userId: kidId, delta: 10 }, boss);
  assert.equal((await state(kid)).me.nextExpiry.amount, 10);
  const waiting = (await state(kid)).requests.find(x => x.status === 'pending');
  await call('cancel_request', { id: waiting.id }, kid);
  await rejects(money('standard', 100, { payMethod: 'Chips' }), /closed/);
  await call('save_settings', { settings }, boss);

  const item = { name: 'Hidden <Plan>', tier: 'pro', price: 250, priceYear: 0, pointsPrice: 0, desc: 'x', active: false };
  await rejects(call('save_item', { item: { ...item, price: '' } }, boss), /Price/);
  await call('save_item', { item }, boss);
  const made = (await state(boss)).items.find(i => i.name === 'Hidden <Plan>');
  assert.ok(made);
  assert.ok(!(await state(kid)).items.some(i => i.id === made.id), 'hidden plans stay hidden');
  await rejects(money(made.id, 250), /no longer available/);
  await call('save_item', { item: { ...made, active: true } }, boss);
  const freed = (await state(kid)).requests.find(x => x.status === 'pending');
  await call('cancel_request', { id: freed.id }, kid);
  await rejects(points(made.id, 0), /cannot be bought with points/);
  await rejects(money(made.id, 0, { term: 'year' }), /not sold/);
  await call('delete_item', { id: made.id }, boss);
  assert.equal((await state(boss)).items.length, 7);

  // gift code: hidden from members, once per account
  assert.equal((await state(kid)).settings.giftCode, undefined);
  assert.equal((await state(boss)).settings.giftCode, 'MATRIX25');
  const before = (await state(kid)).me.points;
  await rejects(call('use_code', { code: 'nope' }, kid), /does not work/);
  await call('use_code', { code: ' matrix25 ' }, kid);
  assert.equal((await state(kid)).me.points, before + 25);
  await rejects(call('use_code', { code: 'MATRIX25' }, kid), /already used/);
  for (let i = 0; i < 5; i++) await rejects(call('use_code', { code: 'x' }, kid), /does not work/);
  await rejects(call('use_code', { code: 'MATRIX25' }, kid), /Too many/);

  // refunding an earlier period pulls stacked time back
  const other = (await call('signup', { username: 'other', password: 'secret3', agreed: true })).token;
  const buy = async () => {
    await call('send_request', { itemId: 'pro', kind: 'money', term: 'month', expectedCost: 150, payMethod: 'Cash', proof: 'gave cash', signature: 'other' }, other);
    const q = (await state(other)).requests.find(x => x.status === 'pending');
    await call('decide_request', { id: q.id, decision: 'confirm', expectedItemId: 'pro', expectedTerm: 'month' }, boss);
    return q.id;
  };
  const one = await buy(), two = await buy();
  const endOf = async rid => Date.parse((await state(other)).plans.find(p => p.requestId === rid).endsAt);
  const firstEnd = await endOf(one);
  assert.ok(await endOf(two) - firstEnd > 27 * 864e5);
  await call('decide_request', { id: one, decision: 'refund' }, boss);
  assert.ok(Math.abs(await endOf(two) - firstEnd) < 4 * 864e5, 'only one paid month is left');

  // snacks and gift cards: pay, confirm, hand over
  assert.deepEqual((await state(other)).items.filter(i => i.category === 'treat').map(i => i.name), ['Smarties', 'Cookies', 'Chips', 'Gift card']);
  const plansBefore = (await state(other)).plans.length;
  await call('send_request', { itemId: 'cookies', kind: 'money', expectedCost: 100, payMethod: 'Cash', proof: 'gave a coin' }, other);
  let t = (await state(other)).requests.find(x => x.status === 'pending');
  assert.deepEqual([t.category, t.term, t.points], ['treat', 'once', 100]);
  await rejects(call('decide_request', { id: t.id, decision: 'give' }, boss), /nothing to hand over/);
  await rejects(call('edit_request', { id: t.id, itemId: 'pro', term: 'month' }, boss), /same kind/);
  await call('edit_request', { id: t.id, itemId: 'chips', term: 'once' }, boss);
  await call('decide_request', { id: t.id, decision: 'confirm', expectedItemId: 'chips', expectedTerm: 'once' }, boss);
  assert.equal((await state(other)).plans.length, plansBefore, 'a snack is not a plan');
  await call('decide_request', { id: t.id, decision: 'give' }, boss);
  assert.equal((await state(other)).requests.find(x => x.id === t.id).status, 'done');
  await call('decide_request', { id: t.id, decision: 'refund' }, boss);
  await call('adjust_points', { userId: (await state(other)).me.id, delta: 1000 }, boss);
  await call('send_request', { itemId: 'smarties', kind: 'points', expectedCost: 500 }, other);
  t = (await state(other)).requests.find(x => x.itemId === 'smarties');
  assert.deepEqual([t.status, t.category], ['confirmed', 'treat']);
  await rejects(call('grant_plan', { userId: (await state(other)).me.id, itemId: 'smarties', term: 'month' }, boss), /not a plan/);

  // deleting an account removes its data, but never the owner
  const otherId = (await state(other)).me.id;
  await rejects(call('delete_member', { userId: (await state(boss)).me.id }, boss), /owner account/);
  await call('delete_member', { userId: otherId }, boss);
  await rejects(state(other), /sign in again/);
  const after = await state(boss);
  assert.ok(![...after.plans, ...after.requests].some(x => x.userId === otherId) && !after.players.some(x => x.id === otherId));

  await rejects(call('change_password', { current: 'wrong1', password: 'newpass1' }, kid), /Current/);
  await call('change_password', { current: 'secret2', password: 'newpass1' }, kid);
  await state(kid); // this session survives
  await call('reset_password', { userId: kidId, password: 'reset123' }, boss);
  await rejects(state(kid), /sign in again/);
  const again = (await call('login', { username: 'member', password: 'reset123' })).token;
  await call('logout', {}, again);
  await rejects(state(again), /sign in again/);

  for (let i = 0; i < 8; i++) await rejects(call('login', { username: 'member', password: 'bad999' }), /Wrong/);
  await rejects(call('login', { username: 'member', password: 'reset123' }), /Too many/);
}

const sql = process.argv.includes('--sql');
run(sql ? sqlCall() : previewCall())
  .then(() => console.log((sql ? 'database' : 'preview') + ' rules: all passed'))
  .catch(e => { console.error(e); process.exit(1); });

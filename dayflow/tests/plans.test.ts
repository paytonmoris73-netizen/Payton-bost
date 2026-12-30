import assert from 'node:assert/strict';
import test from 'node:test';
import { annualPerMonth, annualSaving, COMPARISON, PRICES } from '../src/config/plans';
import { bannerUnit } from '../src/config/ads';
import { planOf } from '../src/logic/entitlement';
import { attempt, noStore, type PurchaseResult } from '../src/services/billing';

const NOW = 1_800_000_000_000, DAY = 86_400_000;
const record = { plan: 'plus', period: 'annual', store: 'play', expiresAt: NOW + DAY, willRenew: true };

test('a subscription is read from the server record and its dates', () => {
  assert.deepEqual([planOf(record, NOW).plus, planOf(record, NOW).state], [true, 'active']);
  assert.deepEqual([planOf({ ...record, willRenew: false }, NOW).plus, planOf({ ...record, willRenew: false }, NOW).state], [true, 'cancelled']);
  assert.equal(planOf({ ...record, expiresAt: NOW - DAY, graceUntil: NOW + DAY }, NOW).state, 'grace');
  const over = planOf({ ...record, expiresAt: NOW - DAY, graceUntil: NOW - 1 }, NOW);
  assert.deepEqual([over.plus, over.state], [false, 'expired']);
  assert.equal(planOf(record, NOW + DAY).plus, false);
});

test('nothing but a complete Plus record unlocks Plus', () => {
  for (const bad of [null, undefined, {}, true, 'plus', { plan: 'plus' }, { plan: 'plus', expiresAt: '2999' }, { plan: 'free', expiresAt: NOW + DAY }])
    assert.equal(planOf(bad, NOW).plus, false);
});

test('cancelled, failed and missing purchases never claim success', async () => {
  const say = (r: PurchaseResult, confirmed = false, kind: 'purchase' | 'restore' = 'purchase') => attempt(async () => r, () => confirmed, kind);
  assert.match(await say('cancelled'), /cancelled\. Nothing was charged/);
  assert.match(await say('failed'), /didn’t go through/);
  assert.match(await say('pending'), /waiting for approval/);
  assert.match(await attempt(async () => { throw new Error('store down'); }, () => true, 'purchase'), /didn’t go through/);
  assert.match(await attempt(() => noStore.purchase('monthly'), () => false, 'purchase'), /aren’t set up/);
  // "completed" from the app's side isn't enough without the server's record.
  assert.match(await say('completed'), /once it has been verified/);
  assert.match(await say('completed', false, 'restore'), /No active subscription/);
  assert.equal(await say('completed', true, 'restore'), 'You have DAYFLOW Plus.');
});

test('the advertised prices and essentials are right', () => {
  assert.equal(PRICES.monthly.amount, 5.99);
  assert.equal(PRICES.annual.amount, 39.99);
  assert.equal(annualPerMonth(), '$3.33');
  assert.equal(annualSaving(), 44);
  for (const [, free] of COMPARISON[0].rows) assert.equal(free, true);
});

test('ads use test ids while developing, your own in release, and nothing if unset', () => {
  const ids = { android: 'ca-app-pub-1/2', ios: '' };
  assert.equal(bannerUnit('android', ids, true, 'TEST'), 'TEST');
  assert.equal(bannerUnit('android', ids, false, 'TEST'), 'ca-app-pub-1/2');
  assert.equal(bannerUnit('ios', ids, false, 'TEST'), null);
  assert.equal(bannerUnit('web', ids, true, 'TEST'), null);
});

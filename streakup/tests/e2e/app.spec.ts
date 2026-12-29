import { expect, test, type Page } from '@playwright/test';

const errors: string[] = [];
test.beforeEach(({ page }) => {
  errors.length = 0;
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
});
test.afterEach(() => expect(errors).toEqual([]));

// Tab screens stay mounted, so look only at what is on screen.
const see = (page: Page, text: string | RegExp) => expect(page.getByText(text).filter({ visible: true }).first()).toBeVisible();
const press = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' }).filter({ visible: true }).first().click();
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).filter({ visible: true }).last().click();

async function onboard(page: Page, year = '1990') {
  await page.goto('/');
  await press(page, 'Make today count');
  await press(page, 'Focus');
  await press(page, 'Continue');
  await press(page, /Around 10 minutes/);
  await press(page, 'Continue');
  await press(page, 'Not now');
  await press(page, 'Continue');
  await see(page, 'Enter the four-digit year you were born.');
  await page.getByLabel('Year of birth').fill(year);
  await press(page, 'Continue');
  await press(page, 'Choose for me');
  await expect(page).toHaveURL(/\/today$/);
}

/** Pick a tier from today's three, whether or not one is already chosen. */
async function pick(page: Page, tier: 'Quick' | 'Standard' | 'Stretch') {
  const change = page.getByRole('button', { name: 'Change mission' }).filter({ visible: true });
  if (await change.waitFor({ timeout: 2000 }).then(() => true, () => false)) await change.click();
  await press(page, new RegExp(`^${tier}: `));
  await press(page, 'Make this my mission');
}

const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('streakup-v1')!).state);

test('daily drop: view, select, start, complete, rewards, progress, persistence', async ({ page }) => {
  await onboard(page);
  await press(page, 'Change mission');
  for (const tier of ['Quick', 'Standard', 'Stretch']) await expect(page.getByRole('button', { name: new RegExp(`^${tier}: `) })).toBeVisible();
  await press(page, 'Keep current mission');
  await pick(page, 'Stretch');
  await see(page, 'The Daily Drop · Stretch');
  await see(page, 'How to complete it');
  await press(page, 'Start challenge');
  await see(page, /In progress/);
  await press(page, 'Pause');
  await see(page, 'Paused. Ready when you are.');
  await press(page, 'Resume');
  // A double tap must count once.
  await page.getByRole('button', { name: 'Complete mission' }).dblclick();
  await see(page, 'Mission complete');
  await see(page, 'First Step');
  await see(page, 'day streak');
  await see(page, '+70'); // 35 stretch + 15 new category + 20 medal
  await press(page, 'More like this');
  await press(page, 'Back to Today');
  await see(page, 'Completed today');
  await see(page, '1 of 7 planned days this week');
  await see(page, /Level 1 · Starter/);
  await see(page, '70 pts');

  const state = await saved(page);
  expect(state.completions).toHaveLength(1);
  const id = state.completions[0].challengeId;

  await page.goto(`/challenge/${id}`);
  await see(page, 'Completed today');
  await expect(page.getByRole('button', { name: 'Start challenge' })).toHaveCount(0);

  await page.goto('/today');
  await page.reload();
  await see(page, 'Completed today');
  await see(page, '70 pts');
  await tab(page, 'Progress');
  await see(page, 'Personal records');
  await see(page, 'Successful days');
  await tab(page, 'Profile');
  await see(page, 'Achievement showcase');
  await see(page, '70 pts');
  await page.goto('/level');
  await see(page, 'How points work');
  await see(page, '+35');
  await page.goto('/achievements');
  await see(page, /1 of 16 collected/);
  await see(page, 'New');
  await page.goto('/recap');
  await see(page, /1 completed · 70 points/);
  await page.getByRole('switch', { name: 'Points' }).click();
  await expect(page.getByText('70 points', { exact: true })).toHaveCount(0);
  expect((await saved(page)).completions).toHaveLength(1);
});

test('flex days: rest, planned break and a friendly return after time away', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-03-09T12:00:00') });
  await onboard(page);
  await press(page, 'Start challenge');
  await press(page, 'Complete mission');
  await press(page, 'Back to Today');

  await page.clock.setSystemTime(new Date('2026-03-16T12:00:00'));
  await page.reload();
  await see(page, 'Ready when you are.');
  await see(page, 'Choose today’s mission');
  await page.goto('/flex');
  await press(page, '5 days');
  await press(page, 'Plan break');
  await see(page, 'You’re on a break');
  await press(page, 'End break now');
  await press(page, 'End break');
  await press(page, 'Mon 16');
  expect((await saved(page)).rest.dates).toEqual(['2026-03-16']);
});

test('the day rolls over at midnight and a new drop appears', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-03-09T23:59:00') });
  await onboard(page);
  await press(page, 'Start challenge');
  await press(page, 'Complete mission');
  await press(page, 'Back to Today');
  await page.clock.fastForward('02:00');
  await see(page, 'Choose today’s mission');
  const state = await saved(page);
  expect(state.drops.map((d: { dateKey: string }) => d.dateKey)).toEqual(['2026-03-09', '2026-03-10']);
  const [first, second] = state.drops.map((d: { ids: object }) => Object.values(d.ids));
  expect(first.filter((id: string) => second.includes(id))).toEqual([]);
});

test('works offline once loaded, and upgrades data from the first version', async ({ page, context }) => {
  await onboard(page);
  // Web loads screens on demand; a reload fetches Today's before the connection drops.
  await page.reload();
  await see(page, 'The Daily Drop');
  await context.setOffline(true);
  await press(page, 'Start challenge');
  await press(page, 'Complete mission');
  await see(page, 'Mission complete');
  await press(page, 'Back to Today');
  await context.setOffline(false);

  await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('streakup-v1')!);
    delete data.state.drops;
    data.state.custom = [{ id: 'custom-old', title: 'Old one', description: 'Saved by version one', category: 'focus', difficulty: 'easy', minutes: 10, frequency: 'daily', custom: true, levels: { standard: { mission: 'Do the old thing', minutes: 10 } } }];
    data.state.active = [{ challengeId: 'custom-old', level: 'standard', startedAt: Date.now() }];
    data.version = 1;
    localStorage.setItem('streakup-v1', JSON.stringify(data));
  });
  await page.goto('/challenge/custom-old');
  await see(page, 'Do the old thing');
  await see(page, /In progress/);
  expect((await saved(page)).completions).toHaveLength(1);
});

test('explore: search, empty state, save, weekly join, relay', async ({ page }) => {
  await onboard(page);
  await tab(page, 'Explore');
  await see(page, 'Weekly challenges');
  await press(page, 'Join this week');
  await see(page, 'In progress · 0 of 5');
  await press(page, 'Not for me');
  await press(page, 'Reset');
  await tab(page, 'Today');
  await press(page, 'Start challenge');
  await press(page, 'Complete mission');
  await press(page, 'Back to Today');
  await tab(page, 'Explore');
  await see(page, 'In progress · 1 of 5');
  await page.getByLabel('Search challenges').fill('zzzz');
  await see(page, 'No matches');
  await press(page, 'Clear filters');
  await page.getByLabel('Search challenges').fill('tiny story');
  await see(page, '1 challenge');
  await press(page, 'Tiny Story, details');
  await press(page, 'Save for later');
  await see(page, 'Saved for later');
  await press(page, 'Challenge Relay');
  await see(page, 'Relay code SU-CR-STORY');
  await tab(page, 'Slate');
});

test('create validates, previews and saves a private challenge', async ({ page }) => {
  await onboard(page);
  await press(page, 'Create challenges');
  await press(page, 'Preview');
  await see(page, 'Use 3 to 60 characters.');
  await page.getByLabel('Challenge name').fill('Lose weight fast');
  await page.getByLabel('Description').fill('A description that is long enough');
  await press(page, 'Preview');
  await see(page, /can’t host dares/);
  await page.getByLabel('Challenge name').fill('Water the herbs');
  await press(page, 'Preview');
  await see(page, /Private to you/);
  await press(page, 'Save private challenge');
  await see(page, 'Delete challenge');

  await press(page, 'Edit challenge');
  await page.getByLabel('Challenge name').fill('Water every herb');
  await press(page, 'Weekly');
  await press(page, 'Preview');
  await press(page, 'Save changes');
  await see(page, 'Water every herb');
  await press(page, 'Start challenge');
  await press(page, 'Complete mission');
  await press(page, 'Back to Today');
  await page.goto('/mine');
  await tab(page, 'Mine');
  await press(page, 'Water every herb, details');
  await see(page, 'Completed today');
  await press(page, 'Archive challenge');
  await see(page, 'This challenge is archived.');
  await page.goto('/mine');
  await tab(page, 'Archive');
  await see(page, 'Water every herb');
});

test('circles: create, weekly goal, shared progress, block', async ({ page }) => {
  await onboard(page);
  await tab(page, 'Circles');
  await see(page, 'No Circles yet');
  await press(page, 'Create Circle');
  await see(page, 'Use 2 to 32 characters.');
  await page.getByLabel('Circle name').fill('Morning crew');
  await press(page, 'Create Circle');
  await see(page, 'Invite code');
  await press(page, /Show Up Five/);
  await see(page, /0 of 5 across 1 member/);
  await press(page, 'Add sample members (demo preview)');
  await see(page, /of 15 across 3 members/);
  await press(page, 'Cheer');
  await see(page, 'Cheer sent');
  await press(page, 'Safety options for Sample Ari');
  await press(page, 'Block Sample Ari');
  await press(page, 'Block');
  await see(page, /across 2 members/);
  await press(page, 'Go back');
  await tab(page, 'Today');
  await press(page, 'Start challenge');
  await press(page, 'Complete mission');
  await see(page, 'Team Player');
});

test('under 13: social features stay closed', async ({ page }) => {
  await onboard(page, String(new Date().getFullYear() - 9));
  await tab(page, 'Circles');
  await see(page, 'Circles open at 13');
  await page.goto('/share/fo-single');
  await see(page, 'Sharing opens at age 13.');
});

test('settings pages, relay link and unknown routes', async ({ page }) => {
  await onboard(page);
  for (const [path, text] of [
    ['/settings/account', /Demo mode/], ['/settings/notifications', /not on the web/], ['/settings/privacy', /Everything is off/],
    ['/settings/blocked', 'Nobody blocked'], ['/settings/help', 'How do streaks work?'], ['/settings/edit-profile', 'Save profile'],
    ['/achievements', /0 of 16 collected/], ['/plus', 'Always free'], ['/inbox', 'All quiet'], ['/relay', 'Open challenge'],
    ['/relay/ki-thanks', 'Thank-You Note'], ['/level', 'How points work'], ['/flex', 'Take a break'], ['/mine', 'Nothing here yet'], ['/recap', 'Nothing to recap yet'], ['/nope', 'Nothing here'],
  ] as const) {
    await page.goto(path);
    await see(page, text);
  }
});

test('a relay link opened before onboarding lands on the challenge afterwards', async ({ page }) => {
  await page.goto('/relay/ki-thanks');
  await press(page, 'Make today count');
  for (let i = 0; i < 2; i++) await press(page, 'Skip');
  await press(page, 'Not now');
  await page.getByLabel('Year of birth').fill('1990');
  await press(page, 'Continue');
  await press(page, 'Choose for me');
  await see(page, 'Someone passed you a challenge');
});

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
  await press(page, /One-Task Block|Quiet Pages|Top Three|Settle In|Detail Spotting/);
  await press(page, 'Start my first day');
  await see(page, 'The Daily Drop');
}

test('onboarding, daily drop, completion, persistence', async ({ page }) => {
  await onboard(page);
  await press(page, 'Begin mission');
  await see(page, /In progress/);
  await press(page, 'Complete mission');
  await see(page, 'Mission complete');
  await see(page, 'First Step');
  await press(page, 'Keep it going');
  await see(page, 'Completed today');
  await see(page, '1 of 7 planned days this week');
  await page.reload();
  await see(page, 'Completed today');
  await tab(page, 'Progress');
  await see(page, 'Personal records');
  await tab(page, 'Profile');
  await see(page, 'Achievement showcase');
  await tab(page, 'Today');
  await see(page, 'Completed today');
});

test('explore: search, empty state, save, weekly join, relay', async ({ page }) => {
  await onboard(page);
  await tab(page, 'Explore');
  await see(page, 'Weekly challenges');
  await press(page, 'Join this week');
  await see(page, '0 of 5');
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
  await see(page, /Your private challenge/);
  await see(page, 'Delete challenge');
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
  await press(page, 'Begin mission');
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
    ['/achievements', /0 of 8 collected/], ['/plus', 'Always free'], ['/inbox', 'All quiet'], ['/relay', 'Open challenge'],
    ['/relay/ki-thanks', 'Say Thanks'], ['/nope', 'Nothing here'],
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

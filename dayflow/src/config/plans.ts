/**
 * Everything about plans and prices lives here. These are proposed prices for display; once a store is
 * connected, the price the store reports for each product id is the one that counts.
 */
export const PRICES = {
  currency: 'USD',
  monthly: { amount: 5.99, productId: 'dayflow_plus_monthly' },
  annual: { amount: 39.99, productId: 'dayflow_plus_annual' },
} as const;
export type Period = 'monthly' | 'annual';

export const PLUS_NAME = 'DAYFLOW Plus';
/** Lists a Free account can share at once. Lists already shared are never affected. */
export const FREE_SHARED_LISTS = 3;

export const money = (amount: number) => `$${amount.toFixed(2)}`;
export const annualPerMonth = () => money(Math.floor((PRICES.annual.amount / 12) * 100) / 100);
export const annualSaving = () => Math.floor((1 - PRICES.annual.amount / (PRICES.monthly.amount * 12)) * 100);

/** What Plus unlocks today. Only list things that exist: this drives both the gates and the sales pages. */
export const PLUS_FEATURES = {
  analytics: { title: 'Advanced analytics', pitch: 'Monthly and weekly trends, a breakdown by category and 30-day routine consistency.' },
  scheduling: { title: 'Smart scheduling', pitch: 'Plan a whole weekend or week at once around what’s already on your calendar.' },
  themes: { title: 'More themes', pitch: 'Emerald, Rose and Amber accents across the whole app.' },
  templates: { title: 'Premium routine templates', pitch: 'Ready-made Deep work, Exam prep and Weekly reset routines, steps included.' },
  sharing: { title: 'Unlimited shared lists', pitch: `Free shares up to ${FREE_SHARED_LISTS} lists at a time. Plus has no limit.` },
  noAds: { title: 'No ads', pitch: 'Removes the promotion card from your dashboard.' },
} as const;
export type PlusFeature = keyof typeof PLUS_FEATURES;

export type Cell = boolean | string;
export const COMPARISON: { group: string; hint: string; rows: [label: string, free: Cell, plus: Cell][] }[] = [
  {
    group: 'Everyday essentials', hint: 'Yours for as long as you like, on either plan.',
    rows: [
      ['Unlimited tasks and notes', true, true],
      ['Calendar and events', true, true],
      ['Reminders', true, true],
      ['Routines', true, true],
      ['Sync and offline use', true, true],
      ['On-device assistant', true, true],
    ],
  },
  {
    group: 'Planning and insights', hint: 'For when you want to see further ahead.',
    rows: [
      ['Plan a day', true, true],
      ['Plan a weekend or week', false, true],
      ['Basic insights', true, true],
      ['Advanced analytics', false, true],
    ],
  },
  {
    group: 'Make it yours', hint: 'Extra polish and fewer limits.',
    rows: [
      ['Accent themes', '2', '5'],
      ['Premium routine templates', false, true],
      ['Shared lists', `Up to ${FREE_SHARED_LISTS}`, 'Unlimited'],
      ['No ads', false, true],
    ],
  },
];

/** Ideas for later. Shown as such, and never as something a purchase includes. */
export const NOT_YET = ['Home screen widgets', 'Cloud AI features (needs an AI provider)'];

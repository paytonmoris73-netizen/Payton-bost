import type { CategoryId, Difficulty, Level } from '@/domain/types';

export const CATEGORIES: { id: CategoryId; label: string; blurb: string }[] = [
  { id: 'learn', label: 'Learn', blurb: 'Pick up something new' },
  { id: 'create', label: 'Create', blurb: 'Make something of your own' },
  { id: 'focus', label: 'Focus', blurb: 'One thing at a time' },
  { id: 'organization', label: 'Organization', blurb: 'Clear a little space' },
  { id: 'movement', label: 'Movement', blurb: 'Gentle ways to move' },
  { id: 'kindness', label: 'Kindness', blurb: 'Brighten a day' },
  { id: 'everyday', label: 'Everyday Life', blurb: 'Handy life skills' },
];

export const categoryById = (id: CategoryId) => CATEGORIES.find((c) => c.id === id)!;

export const TIER_LABEL: Record<Level, string> = { quick: 'Quick', standard: 'Standard', stretch: 'Stretch' };

export const DIFFICULTY_LABEL: Record<Difficulty, string> = { easy: 'Easy', moderate: 'Moderate', challenging: 'Challenging' };

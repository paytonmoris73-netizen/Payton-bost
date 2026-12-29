import type { CategoryId, Difficulty, Level } from '@/domain/types';

export const CATEGORIES: { id: CategoryId; label: string; tint: string; blurb: string }[] = [
  { id: 'learn', label: 'Learn', tint: '#8FB8FF', blurb: 'Pick up something new' },
  { id: 'create', label: 'Create', tint: '#C9A7FF', blurb: 'Make something of your own' },
  { id: 'focus', label: 'Focus', tint: '#A99BFF', blurb: 'One thing at a time' },
  { id: 'organization', label: 'Organization', tint: '#8ADBD6', blurb: 'Clear a little space' },
  { id: 'movement', label: 'Movement', tint: '#9FE0B0', blurb: 'Gentle ways to move' },
  { id: 'kindness', label: 'Kindness', tint: '#FFB3C7', blurb: 'Brighten a day' },
  { id: 'everyday', label: 'Everyday Life', tint: '#FFD29A', blurb: 'Handy life skills' },
];

export const categoryById = (id: CategoryId) => CATEGORIES.find((c) => c.id === id)!;

export const LEVELS: { id: Level; label: string }[] = [
  { id: 'quick', label: 'Quick' },
  { id: 'standard', label: 'Standard' },
  { id: 'stretch', label: 'Stretch' },
];

export const DIFFICULTY_LABEL: Record<Difficulty, string> = { easy: 'Easy', moderate: 'Moderate', challenging: 'Challenging' };

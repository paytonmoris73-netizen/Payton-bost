import { Arena } from '../Arena';
import { TropicalResort } from './TropicalResort';
import type { MapDefinition } from './types';

export const MAP_REGISTRY: MapDefinition[] = [
  {
    id: 'tropical_resort',
    name: 'Tropical Resort',
    tagline: 'The flagship map',
    description:
      'A sun-drenched resort built around a central pool — raised cabana platforms linked by an elevated catwalk ring, two resort buildings for cover, fountains, and a palm-lined sandy deck.',
    status: 'available',
    accentColor: '#4fd6ff',
    component: TropicalResort,
    halfExtent: 27.3,
  },
  {
    id: 'legacy_arena',
    name: 'Splash Arena',
    tagline: 'The original test arena',
    description: 'The simple open arena used while SPLASHDOWN was first built. Kept as a lightweight fallback.',
    status: 'available',
    accentColor: '#9fd4f0',
    component: Arena,
    halfExtent: 27.3,
  },
  {
    id: 'abandoned_waterpark',
    name: 'Abandoned Waterpark',
    tagline: 'Coming soon',
    description: 'A derelict waterpark reclaimed by overgrowth — not yet built. Selecting it falls back to Tropical Resort.',
    status: 'coming_soon',
    accentColor: '#7a8f6a',
    halfExtent: 27.3,
  },
  {
    id: 'floating_islands',
    name: 'Floating Islands',
    tagline: 'Coming soon',
    description: 'A chain of small islands connected by rope bridges high above open water — not yet built. Selecting it falls back to Tropical Resort.',
    status: 'coming_soon',
    accentColor: '#f2c14e',
    halfExtent: 27.3,
  },
  {
    id: 'neon_aqua_city',
    name: 'Neon Aqua City',
    tagline: 'Coming soon',
    description: 'A night-time rooftop map lit by neon signage over a flooded city block — not yet built. Selecting it falls back to Tropical Resort.',
    status: 'coming_soon',
    accentColor: '#ff4fd6',
    halfExtent: 27.3,
  },
];

export const DEFAULT_MAP_ID = 'tropical_resort';

export function getMapDefinition(id: string): MapDefinition {
  const found = MAP_REGISTRY.find((m) => m.id === id && m.status === 'available' && m.component);
  if (found) return found;
  return MAP_REGISTRY.find((m) => m.id === DEFAULT_MAP_ID)!;
}

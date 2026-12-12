import type { ComponentType } from 'react';

export type MapStatus = 'available' | 'coming_soon';

export interface MapDefinition {
  id: string;
  name: string;
  tagline: string;
  description: string;
  status: MapStatus;
  accentColor: string;
  /** Only set for 'available' maps — the actual 3D scene content. */
  component?: ComponentType;
  /** Half-extent of the playable square, matching the component's own walls/clamping. */
  halfExtent: number;
}

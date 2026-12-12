import type { Ref } from 'react';
import type { Group } from 'three';
import type { SkinColorSet } from '@splashdown/shared';

export interface WeaponModelProps {
  /** Current ammo / capacity, 0..1 — drives the visible water level in the reservoir. */
  ammoFraction: number;
  /** 0..1 — charge-up progress for 'charge'/'overdrive' weapons, drives extra glow. */
  charge: number;
  colors: SkinColorSet;
  /** Forwarded to an empty anchor at the barrel tip, in local weapon space. World-space muzzle transform is read from this each frame by the weapon controller. */
  muzzleRef?: Ref<Group>;
  /** Dual Splashers only: anchor for the second (left-hand) pistol's muzzle. */
  secondaryMuzzleRef?: Ref<Group>;
}

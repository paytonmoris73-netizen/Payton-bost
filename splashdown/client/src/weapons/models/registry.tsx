import type { ComponentType } from 'react';
import type { WeaponId } from '@splashdown/shared';
import type { WeaponModelProps } from './types';
import { WaterBlasterModel } from './WaterBlaster';
import { SplashPistolModel } from './SplashPistol';
import { AquaShotgunModel } from './AquaShotgun';
import { BubbleGunModel } from './BubbleGun';
import { HydroCannonModel } from './HydroCannon';
import { RainbowBlasterModel } from './RainbowBlaster';
import { WaterSniperModel } from './WaterSniper';
import { DualSplashersModel } from './DualSplashers';
import { TsunamiRifleModel } from './TsunamiRifle';
import { AquaPrimeModel } from './AquaPrime';

export const WEAPON_MODEL_REGISTRY: Record<WeaponId, ComponentType<WeaponModelProps>> = {
  water_blaster: WaterBlasterModel,
  splash_pistol: SplashPistolModel,
  aqua_shotgun: AquaShotgunModel,
  bubble_gun: BubbleGunModel,
  hydro_cannon: HydroCannonModel,
  rainbow_blaster: RainbowBlasterModel,
  water_sniper: WaterSniperModel,
  dual_splashers: DualSplashersModel,
  tsunami_rifle: TsunamiRifleModel,
  aqua_prime: AquaPrimeModel,
};

export type { WeaponModelProps } from './types';

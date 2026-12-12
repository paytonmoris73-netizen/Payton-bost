import type { WeaponId } from './weaponIds.js';
import type { PlayerProfile } from './profile.js';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface NetPlayerState {
  id: string;
  name: string;
  position: Vec3;
  yaw: number;
  pitch: number;
  weaponId: WeaponId;
  health: number;
  moving: boolean;
  sprinting: boolean;
}

// ---- Client -> Server ----

export type ClientMessage =
  | { type: 'join'; name: string }
  | { type: 'move'; position: Vec3; yaw: number; pitch: number; moving: boolean; sprinting: boolean }
  | { type: 'fire'; weaponId: WeaponId; clientShotId: string; origin: Vec3; direction: Vec3; charge?: number }
  | { type: 'reload'; weaponId: WeaponId }
  | { type: 'switchWeapon'; weaponId: WeaponId }
  | { type: 'equipLoadout'; weaponId: WeaponId; skinId?: string; trailColorId?: string; killEffectId?: string; charmId?: string }
  | { type: 'ping'; t: number };

// ---- Server -> Client ----

export type ServerMessage =
  | { type: 'welcome'; selfId: string; profile: PlayerProfile; players: NetPlayerState[] }
  | { type: 'playerJoined'; player: NetPlayerState }
  | { type: 'playerLeft'; id: string }
  | { type: 'playerMoved'; id: string; position: Vec3; yaw: number; pitch: number; moving: boolean; sprinting: boolean }
  | { type: 'playerWeaponChanged'; id: string; weaponId: WeaponId }
  | {
      type: 'shotFired';
      shooterId: string;
      clientShotId: string | null;
      weaponId: WeaponId;
      origin: Vec3;
      direction: Vec3;
      charge?: number;
    }
  | { type: 'fireRejected'; clientShotId: string; reason: 'cooldown' | 'noAmmo' | 'notOwned' | 'reloading' }
  | { type: 'ammoUpdate'; weaponId: WeaponId; ammo: number }
  | { type: 'reloadStarted'; weaponId: WeaponId; durationMs: number }
  | { type: 'reloadComplete'; weaponId: WeaponId; ammo: number }
  | { type: 'hitConfirmed'; targetId: string; attackerId: string; damage: number; newHealth: number; weaponId: WeaponId }
  | { type: 'playerDowned'; targetId: string; attackerId: string }
  | { type: 'playerRespawned'; id: string; position: Vec3; health: number }
  | { type: 'xpGained'; amount: number; totalXp: number; weaponId: WeaponId; masteryXp: number }
  | { type: 'weaponUnlocked'; weaponId: WeaponId }
  | { type: 'skinUnlocked'; weaponId: WeaponId; skinId: string }
  | { type: 'loadoutUpdated'; weaponId: WeaponId; skinId: string; trailColorId: string; killEffectId: string; charmId: string }
  | { type: 'error'; message: string }
  | { type: 'pong'; t: number };

import type { WebSocket } from 'ws';
import {
  WEAPON_DATA,
  WEAPON_IDS,
  fireIntervalMs,
  maxRangeMeters,
  damageAtDistance,
  playerLevelFromXp,
  masteryLevelFromXp,
  XP_PER_HIT,
  XP_PER_KILL,
  MASTERY_XP_PER_HIT,
  MASTERY_XP_PER_KILL,
  getSkinsForWeapon,
  TRAIL_COLORS,
  KILL_EFFECTS,
  CHARMS,
  defaultLoadout,
  type WeaponId,
  type PlayerProfile,
  type ClientMessage,
  type ServerMessage,
  type NetPlayerState,
  type Vec3,
} from '@splashdown/shared';
import { ProfileStore } from './profileStore';
import { add, scale, distance, closestPointOnSegment, jitterDirection, normalize } from './vecMath';

const TARGET_RADIUS = 0.6;
const RESPAWN_DELAY_MS = 1600;
const FIRE_TOLERANCE_MS = 30;

interface Session {
  id: string;
  ws: WebSocket;
  profile: PlayerProfile;
  position: Vec3;
  yaw: number;
  pitch: number;
  moving: boolean;
  sprinting: boolean;
  health: number;
  weaponId: WeaponId;
  ammo: Record<string, number>;
  reloading: Record<string, boolean>;
  lastFireAt: Record<string, number>;
  downed: boolean;
}

function randomSpawnPoint(): Vec3 {
  return { x: (Math.random() - 0.5) * 40, y: 0, z: (Math.random() - 0.5) * 40 };
}

function toNetState(s: Session): NetPlayerState {
  return {
    id: s.id,
    name: s.profile.name,
    position: s.position,
    yaw: s.yaw,
    pitch: s.pitch,
    weaponId: s.weaponId,
    health: s.health,
    moving: s.moving,
    sprinting: s.sprinting,
  };
}

/** Authoritative game room: owns every player's ammo, health and XP. Clients only ever send intents. */
export class GameRoom {
  private sessions = new Map<string, Session>();
  private store = new ProfileStore();

  handleJoin(ws: WebSocket, msg: Extract<ClientMessage, { type: 'join' }>): string {
    const profile = this.store.getOrCreate(msg.name || 'Player');
    const ammo: Record<string, number> = {};
    const reloading: Record<string, boolean> = {};
    const lastFireAt: Record<string, number> = {};
    for (const id of WEAPON_IDS) {
      ammo[id] = WEAPON_DATA[id].stats.ammoCapacity;
      reloading[id] = false;
      lastFireAt[id] = -Infinity;
    }
    const session: Session = {
      id: profile.id,
      ws,
      profile,
      position: randomSpawnPoint(),
      yaw: 0,
      pitch: 0,
      moving: false,
      sprinting: false,
      health: 100,
      weaponId: profile.equippedWeapon,
      ammo,
      reloading,
      lastFireAt,
      downed: false,
    };
    this.sessions.set(session.id, session);

    this.sendTo(session, {
      type: 'welcome',
      selfId: session.id,
      profile: session.profile,
      players: [...this.sessions.values()].filter((s) => s.id !== session.id).map(toNetState),
    });
    this.broadcast({ type: 'playerJoined', player: toNetState(session) }, session);
    return session.id;
  }

  handleMessage(sessionId: string, msg: ClientMessage) {
    const session = this.sessions.get(sessionId);
    if (!session) return;
    switch (msg.type) {
      case 'move':
        session.position = msg.position;
        session.yaw = msg.yaw;
        session.pitch = msg.pitch;
        session.moving = msg.moving;
        session.sprinting = msg.sprinting;
        this.broadcast({ type: 'playerMoved', id: session.id, position: msg.position, yaw: msg.yaw, pitch: msg.pitch, moving: msg.moving, sprinting: msg.sprinting }, session);
        break;
      case 'fire':
        this.handleFire(session, msg);
        break;
      case 'reload':
        this.handleReload(session, msg);
        break;
      case 'switchWeapon':
        this.handleSwitchWeapon(session, msg);
        break;
      case 'equipLoadout':
        this.handleEquipLoadout(session, msg);
        break;
      case 'ping':
        this.sendTo(session, { type: 'pong', t: msg.t });
        break;
      default:
        break;
    }
  }

  handleDisconnect(sessionId: string) {
    const session = this.sessions.get(sessionId);
    if (!session) return;
    this.sessions.delete(sessionId);
    this.store.save(session.profile);
    this.broadcast({ type: 'playerLeft', id: sessionId });
  }

  private handleFire(session: Session, msg: Extract<ClientMessage, { type: 'fire' }>) {
    const def = WEAPON_DATA[msg.weaponId];
    if (!def) return;
    if (!session.profile.unlockedWeapons.includes(msg.weaponId)) {
      this.sendTo(session, { type: 'fireRejected', clientShotId: msg.clientShotId, reason: 'notOwned' });
      return;
    }
    if (session.reloading[msg.weaponId]) {
      this.sendTo(session, { type: 'fireRejected', clientShotId: msg.clientShotId, reason: 'reloading' });
      return;
    }
    const now = Date.now();
    const isChargeMode = def.fireMode === 'charge' || def.fireMode === 'overdrive';
    const interval = fireIntervalMs(def.stats);
    if (!isChargeMode && now - session.lastFireAt[msg.weaponId] < interval - FIRE_TOLERANCE_MS) {
      this.sendTo(session, { type: 'fireRejected', clientShotId: msg.clientShotId, reason: 'cooldown' });
      return;
    }
    const ammo = session.ammo[msg.weaponId] ?? 0;
    if (ammo <= 0) {
      this.sendTo(session, { type: 'fireRejected', clientShotId: msg.clientShotId, reason: 'noAmmo' });
      return;
    }

    session.lastFireAt[msg.weaponId] = now;
    session.ammo[msg.weaponId] = ammo - 1;
    this.sendTo(session, { type: 'ammoUpdate', weaponId: msg.weaponId, ammo: session.ammo[msg.weaponId] });
    this.broadcast(
      { type: 'shotFired', shooterId: session.id, clientShotId: msg.clientShotId, weaponId: msg.weaponId, origin: msg.origin, direction: normalize(msg.direction), charge: msg.charge },
      session,
    );
    session.profile.stats.shotsFired++;

    this.resolveHit(session, msg.weaponId, msg.origin, normalize(msg.direction));
    this.store.save(session.profile);
  }

  private resolveHit(shooter: Session, weaponId: WeaponId, origin: Vec3, direction: Vec3) {
    const def = WEAPON_DATA[weaponId];
    const pelletCount = def.fireMode === 'spread' ? def.pelletsPerShot ?? 1 : 1;
    const maxRange = maxRangeMeters(def.stats);
    let best: { target: Session; travel: number } | null = null;

    for (let i = 0; i < pelletCount; i++) {
      const dir = pelletCount > 1 ? jitterDirection(direction, 0.22) : direction;
      const segEnd = add(origin, scale(dir, maxRange));
      for (const other of this.sessions.values()) {
        if (other.id === shooter.id || other.downed) continue;
        const targetCenter = add(other.position, { x: 0, y: 0.9, z: 0 });
        const closest = closestPointOnSegment(origin, segEnd, targetCenter);
        if (distance(closest, targetCenter) <= TARGET_RADIUS) {
          const travel = distance(origin, closest);
          if (!best || travel < best.travel) best = { target: other, travel };
        }
      }
    }

    if (!best) return;
    const dmgBase = def.fireMode === 'spread' ? def.stats.damage / pelletCount : damageAtDistance(def.stats, best.travel);
    const damage = Math.max(1, Math.round(dmgBase));
    best.target.health = Math.max(0, best.target.health - damage);
    this.broadcast({ type: 'hitConfirmed', targetId: best.target.id, attackerId: shooter.id, damage, newHealth: best.target.health, weaponId });
    shooter.profile.stats.hits++;
    this.awardXp(shooter, weaponId, XP_PER_HIT, MASTERY_XP_PER_HIT);

    if (best.target.health <= 0 && !best.target.downed) {
      best.target.downed = true;
      best.target.profile.stats.deaths++;
      shooter.profile.stats.kills++;
      this.broadcast({ type: 'playerDowned', targetId: best.target.id, attackerId: shooter.id });
      this.awardXp(shooter, weaponId, XP_PER_KILL, MASTERY_XP_PER_KILL);
      this.store.save(best.target.profile);
      setTimeout(() => this.respawn(best!.target), RESPAWN_DELAY_MS);
    }
  }

  private respawn(session: Session) {
    if (!this.sessions.has(session.id)) return;
    session.downed = false;
    session.health = 100;
    session.position = randomSpawnPoint();
    this.broadcast({ type: 'playerRespawned', id: session.id, position: session.position, health: session.health });
  }

  private awardXp(session: Session, weaponId: WeaponId, xpAmount: number, masteryAmount: number) {
    const prevMastery = masteryLevelFromXp(session.profile.weaponMasteryXp[weaponId] ?? 0);
    session.profile.xp += xpAmount;
    session.profile.weaponMasteryXp[weaponId] = (session.profile.weaponMasteryXp[weaponId] ?? 0) + masteryAmount;
    const newMastery = masteryLevelFromXp(session.profile.weaponMasteryXp[weaponId]);

    this.sendTo(session, {
      type: 'xpGained',
      amount: xpAmount,
      totalXp: session.profile.xp,
      weaponId,
      masteryXp: session.profile.weaponMasteryXp[weaponId],
    });

    if (newMastery > prevMastery) {
      const newlyUnlocked = getSkinsForWeapon(weaponId).filter((s) => s.unlock.masteryLevel > prevMastery && s.unlock.masteryLevel <= newMastery);
      for (const skin of newlyUnlocked) this.sendTo(session, { type: 'skinUnlocked', weaponId, skinId: skin.id });
    }

    this.checkWeaponUnlocks(session);
  }

  private checkWeaponUnlocks(session: Session) {
    const level = playerLevelFromXp(session.profile.xp).level;
    for (const weaponId of WEAPON_IDS) {
      if (session.profile.unlockedWeapons.includes(weaponId)) continue;
      const req = WEAPON_DATA[weaponId].unlock;
      let shouldUnlock = false;
      if (req.type === 'level' && req.level !== undefined && level >= req.level) shouldUnlock = true;
      if (req.type === 'achievement') {
        const masteredCount = WEAPON_IDS.filter((w) => masteryLevelFromXp(session.profile.weaponMasteryXp[w] ?? 0) >= 5).length;
        if (masteredCount >= 3) shouldUnlock = true;
      }
      if (req.type === 'mastery' && req.requiredWeaponMastery) {
        const lvl = masteryLevelFromXp(session.profile.weaponMasteryXp[req.requiredWeaponMastery.weaponId] ?? 0);
        if (lvl >= req.requiredWeaponMastery.level) shouldUnlock = true;
      }
      if (shouldUnlock) {
        session.profile.unlockedWeapons.push(weaponId);
        this.sendTo(session, { type: 'weaponUnlocked', weaponId });
      }
    }
  }

  private handleReload(session: Session, msg: Extract<ClientMessage, { type: 'reload' }>) {
    const def = WEAPON_DATA[msg.weaponId];
    if (!def || !session.profile.unlockedWeapons.includes(msg.weaponId)) return;
    if (session.reloading[msg.weaponId]) return;
    const ammo = session.ammo[msg.weaponId] ?? def.stats.ammoCapacity;
    if (ammo >= def.stats.ammoCapacity) return;

    session.reloading[msg.weaponId] = true;
    this.sendTo(session, { type: 'reloadStarted', weaponId: msg.weaponId, durationMs: def.reloadTimeMs });
    setTimeout(() => {
      if (!this.sessions.has(session.id)) return;
      session.reloading[msg.weaponId] = false;
      session.ammo[msg.weaponId] = def.stats.ammoCapacity;
      this.sendTo(session, { type: 'reloadComplete', weaponId: msg.weaponId, ammo: session.ammo[msg.weaponId] });
    }, def.reloadTimeMs);
  }

  private handleSwitchWeapon(session: Session, msg: Extract<ClientMessage, { type: 'switchWeapon' }>) {
    if (!session.profile.unlockedWeapons.includes(msg.weaponId)) {
      this.sendTo(session, { type: 'error', message: 'That weapon is not unlocked yet.' });
      return;
    }
    session.weaponId = msg.weaponId;
    session.profile.equippedWeapon = msg.weaponId;
    this.broadcast({ type: 'playerWeaponChanged', id: session.id, weaponId: msg.weaponId }, session);
    this.store.save(session.profile);
  }

  private handleEquipLoadout(session: Session, msg: Extract<ClientMessage, { type: 'equipLoadout' }>) {
    const weaponId = msg.weaponId;
    if (!session.profile.unlockedWeapons.includes(weaponId)) {
      this.sendTo(session, { type: 'error', message: 'That weapon is not unlocked yet.' });
      return;
    }
    const masteryLevel = masteryLevelFromXp(session.profile.weaponMasteryXp[weaponId] ?? 0);
    const current = session.profile.loadouts[weaponId] ?? defaultLoadout();
    const next = { ...current };

    if (msg.skinId) {
      const skin = getSkinsForWeapon(weaponId).find((s) => s.id === msg.skinId);
      if (!skin || skin.unlock.masteryLevel > masteryLevel) {
        this.sendTo(session, { type: 'error', message: 'That skin is not unlocked yet.' });
        return;
      }
      next.skinId = msg.skinId;
    }
    if (msg.trailColorId) {
      const t = TRAIL_COLORS.find((c) => c.id === msg.trailColorId);
      if (!t || t.masteryLevel > masteryLevel) {
        this.sendTo(session, { type: 'error', message: 'That trail color is not unlocked yet.' });
        return;
      }
      next.trailColorId = msg.trailColorId;
    }
    if (msg.killEffectId) {
      const k = KILL_EFFECTS.find((e) => e.id === msg.killEffectId);
      if (!k || k.masteryLevel > masteryLevel) {
        this.sendTo(session, { type: 'error', message: 'That kill effect is not unlocked yet.' });
        return;
      }
      next.killEffectId = msg.killEffectId;
    }
    if (msg.charmId) {
      const c = CHARMS.find((ch) => ch.id === msg.charmId);
      if (!c || c.masteryLevel > masteryLevel) {
        this.sendTo(session, { type: 'error', message: 'That charm is not unlocked yet.' });
        return;
      }
      next.charmId = msg.charmId;
    }

    session.profile.loadouts[weaponId] = next;
    this.store.save(session.profile);
    this.sendTo(session, { type: 'loadoutUpdated', weaponId, skinId: next.skinId, trailColorId: next.trailColorId, killEffectId: next.killEffectId, charmId: next.charmId });
  }

  private sendTo(session: Session, msg: ServerMessage) {
    if (session.ws.readyState === session.ws.OPEN) session.ws.send(JSON.stringify(msg));
  }

  private broadcast(msg: ServerMessage, exclude?: Session) {
    for (const session of this.sessions.values()) {
      if (exclude && session.id === exclude.id) continue;
      this.sendTo(session, msg);
    }
  }
}

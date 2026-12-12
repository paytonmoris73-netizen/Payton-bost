import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { WEAPON_DATA } from '@splashdown/shared';
import { gameConnection } from './connection';
import { usePlayerStore } from '../state/playerStore';
import { useInventoryStore } from '../state/inventoryStore';
import { useUiStore } from '../state/uiStore';
import { useWeaponRuntimeStore } from '../state/weaponRuntimeStore';
import { useVfx } from '../vfx/VfxManager';
import { playWeaponFire, playWeaponImpact } from '../audio/weaponSounds';

/** Wires every ServerMessage into client state + world VFX. Mount once under <VfxManager>. */
export function useNetSync() {
  const vfx = useVfx();
  const vfxRef = useRef(vfx);
  vfxRef.current = vfx;

  useEffect(() => {
    const offMsg = gameConnection.onMessage((msg) => {
      const player = usePlayerStore.getState();
      const inventory = useInventoryStore.getState();
      const runtime = useWeaponRuntimeStore.getState();
      const ui = useUiStore.getState();

      switch (msg.type) {
        case 'welcome': {
          player.setSelfId(msg.selfId);
          inventory.setProfile(msg.profile);
          player.setEquippedWeapon(msg.profile.equippedWeapon);
          player.setRemotes(msg.players.filter((p) => p.id !== msg.selfId));
          break;
        }
        case 'playerJoined': {
          if (msg.player.id !== player.selfId) player.upsertRemote(msg.player);
          break;
        }
        case 'playerLeft': {
          player.removeRemote(msg.id);
          break;
        }
        case 'playerMoved': {
          player.patchRemote(msg.id, { position: msg.position, yaw: msg.yaw, pitch: msg.pitch, moving: msg.moving, sprinting: msg.sprinting });
          break;
        }
        case 'playerWeaponChanged': {
          player.patchRemote(msg.id, { weaponId: msg.weaponId });
          break;
        }
        case 'shotFired': {
          if (msg.shooterId === player.selfId) break; // we already rendered our own shot locally
          const def = WEAPON_DATA[msg.weaponId];
          playWeaponFire(msg.weaponId);
          const origin = new THREE.Vector3(msg.origin.x, msg.origin.y, msg.origin.z);
          const dir = new THREE.Vector3(msg.direction.x, msg.direction.y, msg.direction.z).normalize();
          const speed = def.projectileSpeed;
          const gravity = def.fireMode === 'arc' ? 4.2 : 0.4;
          vfxRef.current.spawnBubble(origin, dir.clone().multiplyScalar(speed), new THREE.Color(def.visuals.emissiveColor), 0.1 * def.splashScale * 4);
          void gravity;
          break;
        }
        case 'ammoUpdate': {
          runtime.setAmmo(msg.weaponId, msg.ammo);
          break;
        }
        case 'reloadStarted': {
          runtime.startReload(msg.weaponId, msg.durationMs);
          break;
        }
        case 'reloadComplete': {
          runtime.completeReload(msg.weaponId, msg.ammo);
          break;
        }
        case 'hitConfirmed': {
          const def = WEAPON_DATA[msg.weaponId];
          if (msg.targetId === player.selfId) {
            player.setHealth(msg.newHealth);
          } else {
            const target = usePlayerStore.getState().remotePlayers[msg.targetId];
            if (target) {
              const pos = new THREE.Vector3(target.position.x, target.position.y + 0.9, target.position.z);
              vfxRef.current.spawnImpactBurst(pos, new THREE.Vector3(0, 1, 0), new THREE.Color(def.visuals.accentColor), def.splashScale);
              playWeaponImpact(msg.weaponId);
            }
          }
          break;
        }
        case 'playerDowned': {
          if (msg.targetId === player.selfId) ui.flashStatus('Soaked! Respawning…', 1800);
          if (msg.attackerId === player.selfId) ui.flashStatus('Splash! Target soaked.', 1500);
          break;
        }
        case 'playerRespawned': {
          if (msg.id === player.selfId) player.setHealth(msg.health);
          else player.patchRemote(msg.id, { health: msg.health, position: msg.position });
          break;
        }
        case 'xpGained': {
          inventory.applyXpGain(msg.weaponId, msg.amount, msg.totalXp, msg.masteryXp);
          break;
        }
        case 'weaponUnlocked': {
          inventory.applyWeaponUnlocked(msg.weaponId);
          ui.flashStatus(`${WEAPON_DATA[msg.weaponId].name} unlocked!`, 3000);
          break;
        }
        case 'skinUnlocked': {
          ui.flashStatus(`New skin unlocked for ${WEAPON_DATA[msg.weaponId].name}!`, 3000);
          break;
        }
        case 'loadoutUpdated': {
          inventory.applyLoadoutUpdated(msg.weaponId, {
            skinId: msg.skinId,
            trailColorId: msg.trailColorId,
            killEffectId: msg.killEffectId,
            charmId: msg.charmId,
          });
          break;
        }
        case 'error': {
          ui.flashStatus(msg.message, 2500);
          break;
        }
        default:
          break;
      }
    });

    const offConn = gameConnection.onConnectionChange((connected) => {
      useUiStore.getState().setConnected(connected);
      if (connected) {
        const name = localStorage.getItem('splashdown_name') ?? `Player${Math.floor(Math.random() * 9000 + 1000)}`;
        gameConnection.send({ type: 'join', name });
      }
    });

    gameConnection.connect();
    return () => {
      offMsg();
      offConn();
    };
  }, []);
}

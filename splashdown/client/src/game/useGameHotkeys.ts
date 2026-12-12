import { useEffect } from 'react';
import { WEAPON_IDS } from '@splashdown/shared';
import { usePlayerStore } from '../state/playerStore';
import { useInventoryStore } from '../state/inventoryStore';
import { useUiStore } from '../state/uiStore';
import { gameConnection } from '../net/connection';

const DIGIT_TO_SLOT: Record<string, number> = {
  Digit1: 0,
  Digit2: 1,
  Digit3: 2,
  Digit4: 3,
  Digit5: 4,
  Digit6: 5,
  Digit7: 6,
  Digit8: 7,
  Digit9: 8,
  Digit0: 9,
};

/** Global weapon-switch (1-0) and inventory (Tab) hotkeys. Mount once at the app root. */
export function useGameHotkeys() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Tab') {
        e.preventDefault();
        useUiStore.getState().toggleInventory();
        return;
      }
      if (e.code === 'Escape') {
        const screen = useUiStore.getState().screen;
        if (screen === 'inventory') useUiStore.getState().closeInventory();
        else if (screen === 'settings') useUiStore.getState().closeSettings();
        else useUiStore.getState().openSettings();
        return;
      }
      const slot = DIGIT_TO_SLOT[e.code];
      if (slot === undefined) return;
      const weaponId = WEAPON_IDS[slot];
      if (!weaponId) return;
      const unlocked = useInventoryStore.getState().profile.unlockedWeapons.includes(weaponId);
      if (!unlocked) return;
      usePlayerStore.getState().setEquippedWeapon(weaponId);
      useInventoryStore.getState().setEquippedWeapon(weaponId);
      gameConnection.send({ type: 'switchWeapon', weaponId });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}

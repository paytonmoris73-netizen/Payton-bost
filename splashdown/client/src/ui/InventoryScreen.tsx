import { useMemo, useState } from 'react';
import {
  WEAPON_IDS,
  WEAPON_DATA,
  RARITY_THEME,
  RARITY_ORDER,
  getSkinsForWeapon,
  TRAIL_COLORS,
  KILL_EFFECTS,
  CHARMS,
  masteryProgress,
  playerLevelFromXp,
  defaultLoadout,
  type WeaponId,
} from '@splashdown/shared';
import { useInventoryStore } from '../state/inventoryStore';
import { usePlayerStore } from '../state/playerStore';
import { useUiStore } from '../state/uiStore';
import { gameConnection } from '../net/connection';
import { WeaponPreviewCanvas } from './WeaponPreviewCanvas';
import { StatBar } from './StatBar';
import { RarityBadge } from './RarityBadge';
import { resolveWeaponColors } from '../weapons/skinResolution';

export function InventoryScreen() {
  const screen = useUiStore((s) => s.screen);
  const profile = useInventoryStore((s) => s.profile);
  const [selected, setSelected] = useState<WeaponId>(profile.equippedWeapon);

  const grouped = useMemo(() => {
    const byRarity = new Map<string, WeaponId[]>();
    for (const id of WEAPON_IDS) {
      const r = WEAPON_DATA[id].rarity;
      if (!byRarity.has(r)) byRarity.set(r, []);
      byRarity.get(r)!.push(id);
    }
    return RARITY_ORDER.filter((r) => byRarity.has(r)).map((r) => ({ rarity: r, weapons: byRarity.get(r)! }));
  }, []);

  if (screen !== 'inventory') return null;

  const def = WEAPON_DATA[selected];
  const unlocked = profile.unlockedWeapons.includes(selected);
  const isEquipped = profile.equippedWeapon === selected;
  const loadout = profile.loadouts[selected] ?? defaultLoadout();
  const colors = resolveWeaponColors(selected, loadout);
  const masteryXp = profile.weaponMasteryXp[selected] ?? 0;
  const mastery = masteryProgress(masteryXp);
  const level = playerLevelFromXp(profile.xp);
  const skins = getSkinsForWeapon(selected);

  function equip() {
    if (!unlocked) return;
    usePlayerStore.getState().setEquippedWeapon(selected);
    useInventoryStore.getState().setEquippedWeapon(selected);
    gameConnection.send({ type: 'switchWeapon', weaponId: selected });
  }

  function pickSkin(skinId: string) {
    gameConnection.send({ type: 'equipLoadout', weaponId: selected, skinId });
  }
  function pickTrail(trailColorId: string) {
    gameConnection.send({ type: 'equipLoadout', weaponId: selected, trailColorId });
  }
  function pickKillEffect(killEffectId: string) {
    gameConnection.send({ type: 'equipLoadout', weaponId: selected, killEffectId });
  }
  function pickCharm(charmId: string) {
    gameConnection.send({ type: 'equipLoadout', weaponId: selected, charmId });
  }

  return (
    <div
      className="sd-inventory sd-fade-in"
      style={{
        position: 'absolute',
        inset: 0,
        background: 'radial-gradient(circle at 50% 0%, rgba(20,60,110,0.55), rgba(2,6,14,0.92))',
        display: 'flex',
        flexDirection: 'column',
        padding: 28,
        gap: 18,
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: '0.04em' }}>ARSENAL</div>
          <div style={{ fontSize: 13, opacity: 0.7 }}>
            Level {level.level} &nbsp;·&nbsp; {level.xpIntoLevel}/{level.xpForNextLevel} XP
          </div>
        </div>
        <button className="sd-glass-btn secondary" onClick={() => useUiStore.getState().closeInventory()}>
          Close (Tab)
        </button>
      </div>

      <div style={{ flex: 1, display: 'flex', gap: 20, minHeight: 0 }}>
        {/* Weapon grid */}
        <div className="sd-glass-panel sd-scrollbar" style={{ width: 300, padding: 16, overflowY: 'auto' }}>
          {grouped.map((group) => (
            <div key={group.rarity} style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: RARITY_THEME[group.rarity].color, letterSpacing: '0.1em', marginBottom: 6 }}>
                {RARITY_THEME[group.rarity].label.toUpperCase()}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {group.weapons.map((id) => {
                  const wUnlocked = profile.unlockedWeapons.includes(id);
                  const isSel = id === selected;
                  const theme = RARITY_THEME[WEAPON_DATA[id].rarity];
                  return (
                    <button
                      key={id}
                      onClick={() => setSelected(id)}
                      style={{
                        textAlign: 'left',
                        padding: '8px 10px',
                        borderRadius: 10,
                        border: `1px solid ${isSel ? theme.color : 'rgba(255,255,255,0.12)'}`,
                        background: isSel ? theme.tint : 'rgba(255,255,255,0.04)',
                        color: wUnlocked ? '#eaf6ff' : 'rgba(234,246,255,0.4)',
                        cursor: 'pointer',
                        position: 'relative',
                      }}
                    >
                      <div style={{ fontSize: 12, fontWeight: 600, lineHeight: 1.25 }}>{WEAPON_DATA[id].name}</div>
                      {!wUnlocked && <div style={{ fontSize: 9, opacity: 0.8, marginTop: 2 }}>🔒 Locked</div>}
                      {profile.equippedWeapon === id && <div style={{ fontSize: 9, color: '#4ade80', marginTop: 2 }}>● Equipped</div>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Detail panel */}
        <div className="sd-glass-panel sd-scrollbar" style={{ flex: 1, padding: 20, overflowY: 'auto', display: 'flex', gap: 24 }}>
          <div style={{ width: 340, flexShrink: 0 }}>
            <div style={{ height: 260, borderRadius: 14, overflow: 'hidden', background: 'radial-gradient(circle, rgba(79,214,255,0.1), transparent 70%)' }}>
              <WeaponPreviewCanvas weaponId={selected} colors={colors} />
            </div>

            <div style={{ marginTop: 14 }}>
              <div style={{ fontSize: 11, opacity: 0.75, marginBottom: 6, letterSpacing: '0.08em' }}>SKIN</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {skins.map((skin) => {
                  const skinUnlocked = mastery.level >= skin.unlock.masteryLevel;
                  const isActive = loadout.skinId === skin.id;
                  return (
                    <button
                      key={skin.id}
                      disabled={!skinUnlocked}
                      onClick={() => pickSkin(skin.id)}
                      title={skinUnlocked ? skin.name : skin.unlock.label}
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 10,
                        border: isActive ? '2px solid #4fe3ff' : '1px solid rgba(255,255,255,0.2)',
                        background: skin.colors.primaryColor,
                        position: 'relative',
                        cursor: skinUnlocked ? 'pointer' : 'not-allowed',
                        opacity: skinUnlocked ? 1 : 0.35,
                      }}
                    >
                      <span style={{ position: 'absolute', bottom: 2, right: 3, width: 12, height: 12, borderRadius: '50%', background: skin.colors.accentColor }} />
                    </button>
                  );
                })}
              </div>

              <div style={{ fontSize: 11, opacity: 0.75, margin: '14px 0 6px', letterSpacing: '0.08em' }}>WATER TRAIL</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {TRAIL_COLORS.map((t) => {
                  const unlockedTrail = mastery.level >= t.masteryLevel;
                  return (
                    <button
                      key={t.id}
                      disabled={!unlockedTrail}
                      onClick={() => pickTrail(t.id)}
                      title={unlockedTrail ? t.name : `Mastery level ${t.masteryLevel}`}
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        border: loadout.trailColorId === t.id ? '2px solid white' : '1px solid rgba(255,255,255,0.3)',
                        background: t.color,
                        opacity: unlockedTrail ? 1 : 0.3,
                        cursor: unlockedTrail ? 'pointer' : 'not-allowed',
                      }}
                    />
                  );
                })}
              </div>

              <div style={{ fontSize: 11, opacity: 0.75, margin: '14px 0 6px', letterSpacing: '0.08em' }}>KILL EFFECT</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {KILL_EFFECTS.map((k) => {
                  const unlockedFx = mastery.level >= k.masteryLevel;
                  return (
                    <button
                      key={k.id}
                      disabled={!unlockedFx}
                      onClick={() => pickKillEffect(k.id)}
                      className="sd-glass-btn secondary"
                      style={{
                        padding: '5px 12px',
                        fontSize: 11,
                        opacity: unlockedFx ? 1 : 0.35,
                        borderColor: loadout.killEffectId === k.id ? '#4fe3ff' : undefined,
                      }}
                    >
                      {k.name}
                    </button>
                  );
                })}
              </div>

              <div style={{ fontSize: 11, opacity: 0.75, margin: '14px 0 6px', letterSpacing: '0.08em' }}>CHARM</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {CHARMS.map((c) => {
                  const unlockedCharm = mastery.level >= c.masteryLevel;
                  return (
                    <button
                      key={c.id}
                      disabled={!unlockedCharm}
                      onClick={() => pickCharm(c.id)}
                      className="sd-glass-btn secondary"
                      style={{
                        padding: '5px 12px',
                        fontSize: 11,
                        opacity: unlockedCharm ? 1 : 0.35,
                        borderColor: loadout.charmId === c.id ? '#4fe3ff' : undefined,
                      }}
                    >
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
              <div style={{ fontSize: 24, fontWeight: 800 }}>{def.name}</div>
              <RarityBadge rarity={def.rarity} />
            </div>
            <div style={{ fontSize: 13, color: def.visuals.accentColor, fontWeight: 600, marginBottom: 10 }}>{def.tagline}</div>
            <div style={{ fontSize: 13, opacity: 0.85, lineHeight: 1.5, marginBottom: 18 }}>{def.description}</div>

            <StatBar label="Damage" value={def.stats.damage} color="#ff8a8a" />
            <StatBar label="Fire Rate" value={def.stats.fireRate} color="#ffd36f" />
            <StatBar label="Range" value={def.stats.range} color="#7fd6ff" />
            <StatBar label="Mobility" value={def.stats.mobility} color="#4ade80" />
            <div style={{ fontSize: 12, opacity: 0.8, marginTop: 6 }}>Ammo capacity: {def.stats.ammoCapacity}</div>

            <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
              <div style={{ fontSize: 11, opacity: 0.75, marginBottom: 4, letterSpacing: '0.08em' }}>WEAPON MASTERY — LEVEL {mastery.level}</div>
              <StatBar label="Progress" value={mastery.xpIntoLevel} max={mastery.xpForNextLevel} color="#b07bff" />
            </div>

            <div style={{ marginTop: 20 }}>
              {!unlocked ? (
                <div className="sd-glass-panel" style={{ padding: '12px 16px', fontSize: 13 }}>
                  🔒 {def.unlock.label}
                </div>
              ) : (
                <button className="sd-glass-btn" disabled={isEquipped} onClick={equip} style={{ width: 180 }}>
                  {isEquipped ? 'Equipped' : 'Equip'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

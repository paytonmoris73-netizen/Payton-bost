# SPLASHDOWN

A 3D multiplayer water-blaster game. Ten hand-built weapons, each with its own
silhouette, animations, water VFX and sounds — all procedurally modeled and
synthesized, no external art or audio assets.

## Stack

- **client/** — React + TypeScript + Vite + [react-three-fiber](https://github.com/pmndrs/react-three-fiber) (Three.js). First-person 3D game client.
- **server/** — Node + `ws`. Authoritative multiplayer server: validates ammo/fire-rate, resolves hits, owns XP/progression/unlocks. Clients never decide their own damage.
- **shared/** — Weapon data, rarity/progression formulas, and the client↔server message protocol, shared by both.

## Running it locally

```bash
npm install            # installs all three workspaces
npm run dev:server      # starts the game server on ws://localhost:8787
npm run dev:client      # in another terminal — starts the client on http://localhost:5173
```

Open `http://localhost:5173` in two browser tabs/windows to test multiplayer locally.

**Controls:** mouse look · WASD move · Shift sprint · Space jump · click to fire ·
R reload · F inspect · 1–0 switch weapon · Tab opens the Arsenal (inventory/customization).

## What's implemented

- **10 unique weapons** (`shared/src/weaponData.ts`): Water Blaster, Splash Pistol, Aqua
  Shotgun, Bubble Gun, Hydro Cannon, Rainbow Blaster, Water Sniper, Dual Splashers,
  Tsunami Rifle, Aqua Prime — each with distinct stats, rarity, fire mode, and a
  fully procedural 3D model (`client/src/weapons/models/`) built from Three.js
  primitives + a custom animated water-fill shader and glass transmission
  material, so every weapon is visually distinct and nothing is a recolor of
  another model.
- **Weapon mechanics**: per-weapon fire modes (stream / semi / spread / arc /
  charge / precision / prismatic / overdrive / dual-wield), ammo, reload,
  empty-ammo feedback, weapon switching — all server-validated.
- **Procedural animation rig** (`client/src/animation/useWeaponAnimator.ts`):
  idle sway, walk/sprint bob, jump/land, fire recoil, reload, switch-draw and
  inspect — one shared state machine driving all ten very differently shaped
  weapons.
- **Water VFX** (`client/src/vfx/`): a pooled, zero-per-frame-allocation
  instanced-particle system for trails, droplets, splash rings and bubbles,
  shared by every weapon and scaled by each weapon's `splashScale`.
- **Procedural audio** (`client/src/audio/synth.ts`): every weapon's fire/
  reload/empty/impact sound is synthesized from the Web Audio API per its
  `ToneSpec` — no audio files.
- **Multiplayer** (`server/src/gameRoom.ts`): WebSocket server is the sole
  authority on ammo, cooldowns, hit detection and damage; it also tracks XP,
  weapon mastery, unlocks and persists player profiles to
  `server/src/data/profiles.json`.
- **Progression & customization**: player level and per-weapon mastery XP,
  weapon unlock requirements (level- and achievement-gated), skins, water
  trail colors, kill effects and charms — all server-validated against
  mastery thresholds (`shared/src/skins.ts`, `shared/src/progression.ts`).
- **Arsenal UI** (`client/src/ui/InventoryScreen.tsx`): glass-aesthetic
  inventory with a live rotating 3D weapon preview, rarity-grouped collection
  grid, stat bars, unlock requirements and skin/trail/effect/charm pickers.

## Project layout

```
shared/src/
  weaponData.ts     weapon stats, rarity, fire mode, audio tone specs
  derived.ts        0-100 balance stats -> real fire-rate/range/speed formulas
  progression.ts    XP curves, weapon mastery
  skins.ts          skins, trail colors, kill effects, charms
  network.ts        client<->server message protocol

client/src/
  weapons/models/   one file per weapon's procedural 3D model + shared parts
  materials/        glossy body + glass reservoir + animated water-fill shader
  vfx/              pooled particle system (trails/droplets/splashes/bubbles)
  animation/        shared first-person animation state machine
  weapons/useWeaponController.ts   fire/reload/ammo logic per weapon
  engine/           first-person controller, arena, remote player rendering
  net/              WebSocket client + state sync
  ui/               HUD + Arsenal (inventory/customization) screen

server/src/
  gameRoom.ts       session management, hit resolution, XP/unlocks
  profileStore.ts   file-backed player profile persistence
```

# FISHTANK

Endless underwater arcade survival — tap to swim, dodge coral/pipes/seaweed/jellyfish, beat your best score.

```bash
npm install
npm run dev        # http://localhost:5176
npm run build      # typecheck + production build -> dist/
npm run preview    # serve the production build locally
```

Stack: vanilla TypeScript + Canvas 2D (no framework — the render loop doesn't
need one). Vite for dev/build. Zero external audio/image assets: all sound is
synthesized at runtime with WebAudio, all art is drawn procedurally on canvas.

## Architecture

```
src/
  main.ts            entry point, wires Game <-> UI
  style.css          all DOM/overlay styling
  game/
    constants.ts      every tunable gameplay number in one place
    types.ts           shared TS types
    player.ts           fish physics (gravity, flap, hold-to-ascend, rotation)
    obstacles.ts        obstacle spawner + difficulty ramp (object pooled via filter, ids reused)
    collision.ts        circle/rect + circle/circle hit tests
    fish.ts             the 8 unlockable fish species' data
    fishRenderer.ts      shared canvas drawing for any fish (menu, collection, gameplay)
    obstacleRenderer.ts  canvas drawing for pillars/coral/seaweed/urchins/coins/jellyfish
    background.ts        always-animated parallax underwater backdrop
    particles.ts         pooled bubble/sparkle/debris particles
    audio.ts             WebAudio synthesized SFX + ambient music, mute toggles
    save.ts              localStorage persistence (best score, coins, unlocks, settings)
    input.ts             unified pointer/touch/Spacebar input, debounced
    game.ts              state machine + main loop (MENU/READY/PLAYING/GAME_OVER/PAUSED)
  ui/
    ui.ts               all DOM overlays: menu, game over, pause, collection, settings, HUD
```

## Controls

- **Tap / click / hold Space**: swim up. Release to let gravity pull you down.
- Works with mouse, touch, and keyboard simultaneously; multi-touch and
  OS key-repeat are filtered out so input never double-fires.

## Design notes

- Logical playfield is a fixed `480x800` coordinate space, scaled to fit any
  canvas size with letterboxing — same gameplay feel on phones, tablets and
  desktop browsers.
- Difficulty (gap size, obstacle spacing, scroll speed) ramps smoothly from
  score 0 to ~40 using an ease-out curve, then holds steady — it never keeps
  getting harder forever, so late-game survival is about skill, not an
  impossible wall.
- The floor is lethal and death is detected the instant the hitbox would
  cross it (no "resting on the bottom while still alive" bug).
- Everything persists in `localStorage` under `fishtank:save:v1`: best score,
  coins, unlocked fish, selected fish, and settings. Corrupt/missing storage
  falls back to sane defaults instead of crashing.

## QA

A `window.__fishtank.game` debug hook is exposed for console inspection /
automated testing (e.g. driving a Playwright bot off real `game.player` and
`game.obstacles` state) — it has no effect on normal gameplay.

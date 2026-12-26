# Swamp Slap

A Roblox arm-movement tag game: frogs, a plaza hub and five maps (Wildwood, Frostfall, Sunscar Canyon, Sky Islands, Sunken Lab).

## Play it
1. Open `SwampSlap.rbxlx` in Roblox Studio.
2. Press Play. For tag: Test tab > Clients and Servers > 2 players.

Maps are built by scripts when the game starts, so the edit view is empty until you press Play.

## Controls
| | Hands | Slide |
|---|---|---|
| PC | left click (alternates) or Q / E | Shift |
| Gamepad | L2 / R2 | B |
| Phone, tablet | L / R buttons | Slide button |
| VR | swing your arms; hold a trigger to grip a rope | - |

Aim at the floor and press to push off. Press and hold on a wall to hang; grab higher with the other hand to climb; let go to leap.

## Edit
- Feel: `src/shared/Config.luau`
- Sky, fog, ambient sound ids: `src/shared/Moods.luau`
- Maps: `src/server/Maps/`
- Rebuild: `rojo build -o SwampSlap.rbxlx` ([Rojo](https://rojo.space))
- Tests: `lune run tests/run` ([Lune](https://lune-org.github.io/docs))

## Not done / not verified
- Never run inside Roblox: movement feel, collisions, replication, touch, gamepad, VR and frame rate are untested.
- Anti-cheat only rejects too-fast moves and passing through walls; a modified client could still hover.
- No ambient audio until you add sound ids. Scenery is made of basic parts and terrain, not sculpted models.
- Phone/low-end performance is unmeasured. No saving of secrets or best times.

## Browser preview
`lune run web/export` rebuilds `web/index.html` from `web/template.html`, the map scripts and Config. Its movement code is a separate JavaScript copy, so change both when changing movement rules.

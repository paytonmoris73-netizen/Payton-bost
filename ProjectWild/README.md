# PROJECT WILD

Arm-powered VR tag for Meta Quest, starring the WILDS. Unity 6.3 LTS, URP, OpenXR.

## Status, read this first

**This project has never been opened in the Unity Editor or run on a headset.** It was written in a
cloud container without Unity. Nothing here counts as "working in VR" until you run the checklist in
[docs/TESTING.md](docs/TESTING.md).

| What | How it was checked |
|---|---|
| Movement engine, match rules, network snapshot, launch arcs | 53 automated tests run outside Unity, against analytic box worlds (not PhysX) |
| All other C# | Compiles with 0 errors against the engine and editor libraries of Unity 6000.0.27f1 |
| URP and XR Hands calls | Compile against stubs; names compared by reading URP (bundled with 6000.0.27f1) and XR Hands 1.7.3 source |
| Package versions for XR Hands, OpenXR, XR Management | Exist in Unity's registry; not resolved in an editor |
| Shaders, running the builder, generated scenes and prefabs, XR setup, the 6000.3 editor itself | **Not checked** |

## Quick start

1. Open this folder (`ProjectWild/`) in Unity 6.3 LTS with Android Build Support.
2. Menu **Project Wild > Build Everything**. This generates materials, creatures, the player prefab, the lobby and every map.
3. Enable OpenXR for Android and build: [docs/SETUP.md](docs/SETUP.md).

## Implemented (code complete, awaiting in-headset testing)

- Tracked head, controllers, and optical hand tracking (fist = grip)
- Arm locomotion with momentum, friction, speed limits, collision and no-tunnelling hands
- Climbing, wall bouncing, vine swinging, jumping (arms or physical), slide surfaces, launch pads
- Tracking glitch and recovery protection; respawn with fade
- Snap or smooth turning, sensitivity, speed vignette, recenter, play area outline, poke-button menus
- MOSS, EMBER, BUBBLE, ZIP: procedural models with distinct silhouettes and features (leaves and antlers, lava
  seams and flames, fins and antennae, ears and tail), rosy cheeks, idle animation and expression presets
- **Voice-reactive faces**: the louder you talk, the goofier your WILD. A `VoiceMeter` turns the mic level into
  one smoothed loudness (0-1) in four steps - Quiet, Normal, Loud, Extra Loud - and the face blends with it:
  eyes bulge, the mouth opens, the tongue flops out, the cheeks puff, the head tilts back. Every change is a
  continuous blend from the calm pose, so nothing pops or fades. You see it live on the try-on WILDS at any
  spawn board: talk and all four pull faces with you.
- Lost Jungle map (layered cliffs, waterfalls, giant trees, plants, crystals, sky and mountains) and a Movement Lab
  with two timed routes. Wind sway and flowing water are shader code that has not been run in Unity yet.
- **Frostfall** map: a frozen canyon about 76 x 92 m with a central snow base (courtyard, lodge, elevated
  walkways, lanterns, eight spawns), a frozen waterfall with a climbing route of ice ledges and a shelf
  hidden behind it, an ice cavern mass with a two-mouthed tunnel and a hidden crystal cave, a pine forest
  on bridged perches, an abandoned outpost with a four-level watchtower, a stepped snowy mountain with a
  lookout and a long ice slide, a high ledge network of seven bridged platforms, an ice arch, three launch
  pads and two timed routes. About 227k triangles and 2190 mesh objects before batching, LOD and culling.
- **Winter Lodge lobby**: a snowed-in timber village around a lit tree, and the scene the game starts in.
  Four mode kiosks (TAG, PVP, MINING, DOOM), each with a poke PLAY button; map boards that choose where to
  play; the try-on stand for the WILDS; a market, a standings board and a winter-event corner, all of which
  say plainly that they are decoration. The village is a real level: columns, roofs, candy posts and the
  tree are climbable, six rope bridges link the roofs, and a launch pad returns you to the high route.
  Christmas dressing throughout: strung lights, garlands, wreaths, gifts, snow folk, lanterns.
- Tag and infection rules, compact 46 byte player snapshot, remote avatar interpolation

There is no joystick locomotion. The right stick only turns. A button jump exists but is **off** by default.

## Not implemented

- **Multiplayer is not playable yet.** The game layer is built and tested - player snapshots (with a
  synced voice face), smooth remote-avatar playback, and host-authoritative tag/infection rules - but the
  transport that carries data between two headsets is not written, and nothing has connected two devices.
  The plan is one host plus a free relay ("just 1 server"). See [docs/NETWORKING.md](docs/NETWORKING.md).
- Tag and infection in a live match (rules exist and are tested, nothing drives them yet)
- **PVP and MINING have no rules at all.** Their kiosks load the chosen map so you can roam it; nothing
  scores, times or ends a round. TAG and DOOM map onto the tag and infection rules, which are unit tested
  but not yet driven by a live match either. The kiosks print which is which.
- Shop, currency, cosmetics, leaderboards, friends, daily rewards and events: the lobby has the places for
  them and says each is empty
- In-game creature customization (bodies and colours are editable assets only); expressions have no gameplay triggers
- Audio, music, particles
- Realtime or baked shadows and textures. The look is vertex colour only, still short of the concept art
- Selecting a 90/120 Hz display rate; Meta XR SDK features (only OpenXR is used)
- PC VR build, STORM and VOID, Neon City, Volcanic Island

## Known limitations

- Performance on Quest is unmeasured. The design aims at 72 FPS; only a device profile can confirm it.
- Frostfall is the heaviest map (about 227k triangles before culling, over the 200k working budget). It needs a
  device profile before anything else; the cheapest cuts are the pine count and the cliff displacement grids.
- With hand tracking there is no menu button or stick: open settings from the spawn board; no turning.
- Climbing anchors to fixed world points, so moving platforms cannot be climbed.
- The body is a capsule under the head. Legs and arms of the model do not collide.
- Fast hand motion can leave camera view, where Quest hand tracking loses it. Controllers are recommended.
- The voice-reactive face needs microphone permission, which the game requests on first run; denied, the face
  simply stays calm. You cannot see your own avatar's face in VR, so your own reaction shows on the try-on
  WILDS (a mirror); other players seeing your face is multiplayer, which does not exist yet.

## Layout

```
Assets/ProjectWild/Scripts/Core      movement engine, rules, snapshot (no scene objects)
Assets/ProjectWild/Scripts/...       Player, World, Creatures, Game, UI, Net
Assets/ProjectWild/Editor            generators for every asset and scene
Assets/ProjectWild/Shaders
Tools/CoreTests, Tools/TypeCheck     checks that run with only the .NET 8 SDK
```

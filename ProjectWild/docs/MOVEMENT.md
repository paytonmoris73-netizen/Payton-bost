# Movement tuning

Edit `Assets/ProjectWild/Generated/Config/Movement.asset` (created by Build Everything; kept on rebuild).
Code defaults are in `Scripts/Core/LocomotionSettings.cs`. These are starting values that need headset tuning.

| Feel | Change |
|---|---|
| Pushes too weak or strong | `releaseMultiplier`, `maxReleaseSpeed` (player-side: Sensitivity) |
| Release feels laggy or twitchy | `velocityWindow`: shorter is snappier, longer keeps more momentum |
| Stops too fast after landing | lower `groundFriction` |
| Floaty | raise `gravity` or `airDrag` |
| Hands let go too easily | raise `unstickDistance` |
| Wall redirects | `bounceStrength`, `minBounceSpeed`, `maxBounceSpeed` |
| Vines | `swingPump`, `swingDrag`, `swingReleaseMultiplier` |
| Jumping | `physicalJumpThreshold`, `physicalJumpBoost`, `buttonJump` |

Each mechanic has its own switch: `armLocomotion`, `climbing`, `wallBounce`, `swinging`, `physicalJump`,
`buttonJump`, `sliding`, `launchPads`.

**How it works.** A hand sweeps as a small sphere toward the tracked position. Where it touches, it stays
planted, and the body moves so the tracked hand meets it. On release the body keeps the average velocity of
the last `velocityWindow` seconds. Surfaces are described by a `ClimbableSurface` component.

## Tuning pass: faster and more forgiving

Every speed is 5% up on the first numbers, and the forgiving values are eased a little. These are our own
numbers, reached by tuning our own system; no other game's values were copied, and nothing here has been
felt in a headset yet, so treat them as a starting point and tune from the table above.

| Setting | Was | Now | Why |
|---|---|---|---|
| `maxSpeed` | 9 | 9.45 | +5% top speed |
| `releaseMultiplier` | 1.1 | 1.16 | +5% off every push |
| `maxReleaseSpeed` | 7 | 7.35 | +5% cap on a single push |
| `maxBounceSpeed` | 5 | 5.25 | +5% off a wall |
| `physicalJumpBoost` | 1.6 | 1.68 | +5% on a jump |
| `buttonJumpSpeed` | 3.2 | 3.36 | +5%, still off by default |
| `swingReleaseMultiplier` | 1.15 | 1.2 | more carry off a vine |
| `grabReach` | 0.1 | 0.14 | easier to catch a hold |
| `unstickDistance` | 0.6 | 0.7 | hands stay planted longer |
| `groundFriction` | 9 | 8.2 | momentum carries further |
| `wallHoldGravity` | 0.35 | 0.3 | easier to hang on a wall |
| `physicalJumpThreshold` | 0.9 | 0.82 | jump triggers more readily |
| `velocityWindow` | 0.1 | 0.11 | smoother, less twitchy release |

These are the defaults in `LocomotionSettings`. A `Generated/Config/Movement.asset` that already exists keeps
its own values: edit it in the inspector, or delete it and run Build Everything again to take the new defaults.

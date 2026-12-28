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

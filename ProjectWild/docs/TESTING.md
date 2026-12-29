# In-headset test checklist

Nothing below has been run yet. Start in the **Movement Lab**, clear a space, and keep the Guardian on.

| # | Test | Pass when |
|---|---|---|
| 1 | Look and move your head | View is stable, 1:1, no swim |
| 2 | Hold controllers up, move them | Paws track both hands exactly |
| 3 | Push down and back on the ground | You move forward immediately; momentum carries, then friction stops you |
| 4 | Alternate hands | You can sustain a run and steer |
| 5 | Push both hands down hard | You jump; repeat three times in a row |
| 6 | Press hands and head into walls | Neither passes through |
| 7 | Grip the tower holds | You attach, pull up, and release cleanly |
| 8 | Grip the smooth wall | No attach |
| 9 | Jump at the pink push walls and slap off them | Redirects away, consistent each time |
| 10 | Jump and grip a vine, let go on the up swing | You keep the momentum |
| 11 | Run onto the ice strip and ramp | You glide, without traction |
| 12 | Step on the launch pad | Same arc every time |
| 13 | Cover a controller, then reveal it | No lurch |
| 14 | Snap and smooth turn, recenter, respawn | No drift or jolt |
| 15 | Both timed routes | Checkpoints count in order, time shows |
| 16 | Put controllers down | Hand tracking takes over; fist grips |
| 17 | Walk off an edge and fall below the map | You respawn with a fade |

Then repeat 1 to 6 in the Lost Jungle and try each bridge, the slide, the grotto behind the waterfall and the high nest.

## Performance

Use OVR Metrics Tool or the Unity Profiler over USB. Target: steady 72 FPS, no per-frame GC allocations
from `ProjectWild` code, under roughly 100 draw calls and 200k triangles in view (working budgets, not measured). The offline preview counts about 190k triangles and 540 mesh objects for the whole
Lost Jungle before static batching, LOD and culling, so check frame rate there first.

## What to report

Which step failed, what it felt like, and for movement feel which direction to tune (see MOVEMENT.md).

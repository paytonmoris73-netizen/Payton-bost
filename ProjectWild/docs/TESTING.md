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

## Voice-reactive faces

In any scene, stand at the spawn board where the four WILDS are shown.

| # | Test | Pass when |
|---|---|---|
| V1 | Allow the microphone when first asked | The game continues either way; denying it just keeps the faces calm |
| V2 | Stay quiet | The WILDS hold a calm, closed-mouth smile |
| V3 | Talk at a normal level | Eyes widen a little, the mouth starts to open |
| V4 | Talk loudly | Eyes bulge, the mouth opens, the tongue shows, the head tilts back |
| V5 | Shout | Full goofy face: biggest eyes, widest mouth, head right back |
| V6 | Go from a shout straight to silence | The face eases back to calm over a moment; it does not snap or flicker |
| V7 | Make a sharp clap or knock | The face jumps to loud at once, then relaxes (fast to react, slow to settle) |

## Winter Lodge (the lobby)

The game starts here. `Scenes/Lobby.unity`, also first in Build Settings.

| # | Test | Pass when |
|---|---|---|
| L1 | Poke the PLAY button on the TAG kiosk with no map chosen | It refuses and the readout says to pick a map |
| L2 | Poke CHOOSE on the Frostfall board, then PLAY on TAG | Frostfall loads, and you keep your chosen WILD |
| L3 | Come back and poke PLAY on PVP | The map loads and the kiosk says the rules are not built |
| L4 | Read all four kiosks and both notice boards | Text faces the plaza and is readable, not mirrored |
| L5 | Climb a lodge column onto its roof | Grip holds on timber; the deck itself does not |
| L6 | Cross all six rope bridges around the roofs | A full circuit of the village without touching the ground |
| L7 | Climb the tree by its trunk and stub branches | Trunk and branches grip; the needles do not |
| L8 | Climb a candy post | It grips, and the lantern on top does not block the grab |
| L9 | Step on the plaza launch pad | Same arc, landing on the pavilion roof |
| L10 | Pick each WILD at the try-on stand | Your paws change at once |
| L11 | Stand under the tree and look around | The readout shows the chosen mode and map |

## Frostfall

Load `Scenes/Frostfall.unity`. You start in the courtyard, by the board.

| # | Test | Pass when |
|---|---|---|
| F1 | Climb a lodge column onto the lodge roof | Grip holds on the timber, not on the snow floor |
| F2 | Take the north walkway and the west walkway | You can run both and drop off either side safely |
| F3 | Climb the six ice ledges beside the frozen waterfall | Each is reachable from the one below without a launch pad |
| F4 | From the top ledge, get onto the shelf behind the fall | The shelf is hidden from the courtyard but reachable |
| F5 | Run across the frozen basin at the foot of the fall | You slide; you cannot stop on it |
| F6 | Enter the ice cavern at one mouth and leave by the other | The tunnel floor is slick and the lanterns light it |
| F7 | Find the hidden ice cave above the cavern | Reachable by the rock holds outside, not by accident |
| F8 | Cross the seven high ledges by their bridges | A full loop of the canyon rim without touching the floor |
| F9 | Climb a pine trunk in the forest | Trunks grip, needles do not |
| F10 | Climb the watchtower to the top and bridge to the ledges | Each level is reachable from the one below |
| F11 | Take the mountain shoulders to the lookout, then the ice slide down | The slide delivers you to the floor, not off the map |
| F12 | Climb the ice arch from one foot to the other | The arch is climbable along its whole span |
| F13 | Each of the three launch pads | Same arc every time, and each one lands you on its target |
| F14 | As a tagger, chase a runner through the courtyard | At least two escape routes from every corner of the base |
| F15 | Try to find a spot no one can reach you in | There is none; every perch has a second way up |

## Performance

Use OVR Metrics Tool or the Unity Profiler over USB. Target: steady 72 FPS, no per-frame GC allocations
from `ProjectWild` code, under roughly 100 draw calls and 200k triangles in view (working budgets, not measured). The offline preview counts about 190k triangles and 540 mesh objects for the whole
Lost Jungle before static batching, LOD and culling, so check frame rate there first. Frostfall counts about
227k triangles and 2190 objects, so profile it too; it is over the working budget and may need cuts.

## What to report

Which step failed, what it felt like, and for movement feel which direction to tune (see MOVEMENT.md).

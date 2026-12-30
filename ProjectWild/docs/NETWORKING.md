# Multiplayer

## Honest status

**Playing together does not work yet**, and most of what is missing can only be
finished and tested inside Unity, on two real headsets. What exists today is the
*game layer* for multiplayer: everything except the part that actually carries
bytes between two devices. It compiles against real Unity and is unit tested, but
nothing here has connected two headsets.

| Piece | State |
|---|---|
| `PlayerSnapshot` - one player's head, hands, WILD, role and voice, 47 bytes | **Built, tested** |
| `NetworkRoom` - publishes you ~20x/sec, spawns and plays back everyone else | **Built, compiles** |
| `RemoteAvatar` - smooth playback, slightly in the past, incl. the voice face | **Built** |
| `MatchRules` + `TagDetection` - authoritative tag / infection, run on the host | **Built, tested** |
| `INetworkSession` - the seam a networking library plugs into | **Interface only** |
| `LoopbackSession` - a do-nothing transport for offline testing | **Built** |
| `PhotonPunSession` + `PhotonConnector` - a real transport on Photon PUN2 | **Written, guarded, not yet compiled/run** |
| Two headsets actually connected and tested | **Not done** |

## "Just 1 server"

For a small free game you do **not** run or pay for a server. You use a hosted
*relay* - Photon's cloud or Unity Relay, both free at this size - and one player's
headset is the **host** (the authority that runs the rules). Everyone joins the
same room; that one host is your "1 server". No machine to rent, no monthly bill
until the game is popular enough to outgrow the free tier.

## What's left, and who does it

The only missing piece is a transport, and for the simplest route **it is already
written** - `PhotonPunSession` and `PhotonConnector` in `Scripts/Net/`. They are
guarded by `#if PHOTON_PUN2`, so they compile to nothing (and never break the
build) until you import Photon and switch them on. The remaining work is importing
the package and testing on two headsets, which must happen in Unity, not here.

> The Photon files were written against the PUN2 API but have **not** been
> compiled or run from this container. Treat the first two-headset session as a
> shakedown; small API fixes are expected.

### Turn on multiplayer with Photon PUN2 (simplest, free)

1. **Account + App Id.** Make a free account at dashboard.photonengine.com, create
   an application of type **Photon PUN**, and copy its **App Id**. The free tier
   covers 20 players at once - far more than this game needs.
2. **Import PUN2.** In Unity, open the Asset Store, add **"PUN 2 - FREE"**, and
   import it. Its setup window will ask for the App Id - paste it there.
3. **Switch the code on.** Player Settings > Other Settings > **Scripting Define
   Symbols**, add `PHOTON_PUN2`, and apply. Now `PhotonPunSession` and
   `PhotonConnector` compile.
4. **Wire the scene.** On the object that has `NetworkRoom`:
   - assign `localPlayer` (the `VRPlayerController`), `voice` (the `VoiceLevel`),
     and the four `creatures`;
   - add a **`PhotonConnector`** component next to it and set its `roomName` (any
     shared string) and, if you didn't paste it in step 2, the `appId`.
5. **That's it.** `PhotonConnector` connects, joins the room and binds the session;
   whoever joins first is the host and runs the tag/infection rules; role changes
   are relayed reliably. Build the APK (`Project Wild > Build APK > Game`), install
   on both headsets, launch, and you're in the same room.

### If the game grows: Photon Fusion 2 or Unity Relay

PUN is older; for a bigger game move the transport to **Photon Fusion 2** or
**Unity Netcode + Relay**. Both plug into the same `INetworkSession` seam (host is
the authority), so nothing above `NetworkRoom` changes - you only write a new
adapter.

### The contract an adapter must honour

- `LocalPlayerId` is stable for the session and unique in the room.
- `Publish` is called ~20x/sec; send the latest, drop the old (unreliable is fine).
- `SnapshotReceived` fires for every *other* player's snapshot.
- `PlayerLeft` fires once when someone disconnects.
- Role changes (`RoleChanged`) must be delivered **reliably** - never dropped.

Local movement never waits on any of this; the room only ever *publishes* the
result of the local simulation, so lag can never make your own hands feel heavy.

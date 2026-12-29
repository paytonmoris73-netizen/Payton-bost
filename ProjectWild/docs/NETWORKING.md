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
| **A real transport** (carries snapshots between headsets over the internet) | **Not built** |
| Two headsets actually connected and tested | **Not done** |

## "Just 1 server"

For a small free game you do **not** run or pay for a server. You use a hosted
*relay* - Photon's cloud or Unity Relay, both free at this size - and one player's
headset is the **host** (the authority that runs the rules). Everyone joins the
same room; that one host is your "1 server". No machine to rent, no monthly bill
until the game is popular enough to outgrow the free tier.

## What's left, and who does it

The only missing piece is a class that implements `INetworkSession` on top of a
networking SDK, and a few lines to wire it in. That work happens in Unity on your
machine (the SDK has to be imported into the project), and testing it needs two
headsets - neither of which this cloud setup can do.

### Recommended: Photon Fusion 2 (what most games like this use)

1. Make a free Photon account at dashboard.photonengine.com, create a **Fusion**
   app, copy its **App Id** (the free tier covers 20 players at once).
2. In Unity: import the Photon Fusion 2 package.
3. Write `PhotonSession : INetworkSession`: on `Join`, start a Fusion runner in
   **Shared** mode with the App Id and room name; map Fusion's player ids to
   `LocalPlayerId`; on `Publish`, write the snapshot's 47 bytes to a networked
   property or RPC; raise `SnapshotReceived` / `PlayerLeft` from Fusion callbacks.
4. In the scene, add a `NetworkRoom`, assign the local player, the mic and the
   four `creatures`, set `hostAuthority` on the host, and call
   `room.Bind(new PhotonSession(...))` once you have joined.
5. Relay role changes reliably: on the host, send each `NetworkRoom.RoleChanged`
   to the affected client as a Fusion RPC; on the client, call
   `room.SetLocalRole(...)`.

Unity Netcode for GameObjects + Unity Relay works the same way (implement
`INetworkSession`, host is the authority) if you'd rather stay first-party.

### The contract an adapter must honour

- `LocalPlayerId` is stable for the session and unique in the room.
- `Publish` is called ~20x/sec; send the latest, drop the old (unreliable is fine).
- `SnapshotReceived` fires for every *other* player's snapshot.
- `PlayerLeft` fires once when someone disconnects.
- Role changes (`RoleChanged`) must be delivered **reliably** - never dropped.

Local movement never waits on any of this; the room only ever *publishes* the
result of the local simulation, so lag can never make your own hands feel heavy.

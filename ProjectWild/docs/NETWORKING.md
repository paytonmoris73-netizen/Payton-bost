# Multiplayer: not implemented

## Ready

- `PlayerSnapshot`: head and hands, creature, role; 46 bytes (about 1.4 kB/s per player at 30 Hz before overhead)
- `INetworkSession`: the seam for a transport. Local movement never waits for it
- `RemoteAvatar`: interpolates another player's snapshots
- `MatchRules` / `MatchManager`: tag and infection, to run on the room's authority

## Options

| | Photon Fusion 2 (Shared Mode) | Netcode for GameObjects + Unity Relay |
|---|---|---|
| Hosting | Photon Cloud | Relay, one player hosts |
| Cost | Free tier capped on concurrent users, paid above | Free library, usage-priced services |
| Authority | Distributed, so little cheat protection | Host authority; host leaving needs handling |

**Suggestion, not a commitment:** prototype Fusion Shared Mode first for the quickest path to a ten-player
room, and revisit server authority before any public competitive release. Check current pricing and Quest
support on the vendors' own pages; this was not verified from primary sources.

## Still to do

Capture and publish snapshots, spawn and remove avatars, room codes, host-validated tags, lag tolerance,
voice chat, and the safety features a public social game needs (mute, block, report, age requirements).

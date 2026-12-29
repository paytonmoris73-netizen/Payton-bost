using System;
using System.Collections.Generic;
using ProjectWild.Core;

namespace ProjectWild.Net
{
    /// <summary>
    /// A transport that goes nowhere: it holds the local player only and echoes nothing to a
    /// second device. It lets the whole multiplayer game layer run and be tested with no SDK,
    /// and it is the reference a real adapter (Photon, Unity Relay) mirrors. See docs/NETWORKING.md.
    /// Swap this for a networked INetworkSession to actually play together.
    /// </summary>
    public class LoopbackSession : INetworkSession
    {
        readonly List<PlayerSnapshot> pending = new List<PlayerSnapshot>();

        public bool InRoom { get; private set; }
        public int LocalPlayerId { get; private set; } = 1;

        public event Action<PlayerSnapshot> SnapshotReceived;
        public event Action<int> PlayerLeft;

        public void Join(string room) => InRoom = true;
        public void Leave() { InRoom = false; }

        public void Publish(in PlayerSnapshot local)
        {
            // Nowhere to send; a real transport would serialise and relay this.
            // We record it so a test can confirm the room published at the right rate.
            pending.Add(local);
        }

        /// <summary>Test / tooling hook: how many snapshots the room handed us.</summary>
        public int Published => pending.Count;

        /// <summary>Test / tooling hook: pretend a snapshot arrived from someone else.</summary>
        public void Inject(in PlayerSnapshot remote) => SnapshotReceived?.Invoke(remote);

        /// <summary>Test / tooling hook: pretend a remote player left.</summary>
        public void Drop(int playerId) => PlayerLeft?.Invoke(playerId);
    }
}

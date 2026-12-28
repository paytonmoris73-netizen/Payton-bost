using System;
using ProjectWild.Core;

namespace ProjectWild.Net
{
    /// <summary>
    /// The seam a networking library plugs into. NOT IMPLEMENTED: see docs/NETWORKING.md.
    /// Local movement never waits on this; it only publishes the local result.
    /// </summary>
    public interface INetworkSession
    {
        bool InRoom { get; }
        int LocalPlayerId { get; }
        void Join(string room);
        void Leave();
        void Publish(in PlayerSnapshot local);
        event Action<PlayerSnapshot> SnapshotReceived;
        event Action<int> PlayerLeft;
    }
}

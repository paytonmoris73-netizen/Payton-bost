// Photon PUN2 transport for NetworkRoom. This file is inert until you import the
// "PUN 2 - FREE" package from the Unity Asset Store and add PHOTON_PUN2 to
// Player Settings > Scripting Define Symbols. Until then it compiles to nothing,
// so it never breaks the build. It was written against the PUN2 API but has not
// been compiled or run from the build container - shake it out in Unity on two
// headsets. See docs/NETWORKING.md.
#if PHOTON_PUN2
using System;
using System.Collections.Generic;
using System.IO;
using System.Text;
using ExitGames.Client.Photon;
using Photon.Pun;
using Photon.Realtime;
using ProjectWild.Core;

namespace ProjectWild.Net
{
    /// <summary>
    /// INetworkSession on Photon PUN2. Each player's snapshot goes out as an unreliable
    /// RaiseEvent and arrives the same way; PUN runs the room on Photon's free cloud, so
    /// "1 server" is just one Photon App Id, and whoever is MasterClient is the host.
    /// </summary>
    public class PhotonPunSession : INetworkSession, IOnEventCallback, IMatchmakingCallbacks,
        IInRoomCallbacks, IConnectionCallbacks
    {
        const byte SnapshotEvent = 42;

        readonly string roomName;
        readonly MemoryStream outBuffer = new MemoryStream(PlayerSnapshot.Size);
        readonly RaiseEventOptions toOthers = new RaiseEventOptions { Receivers = ReceiverGroup.Others };

        public bool InRoom => PhotonNetwork.InRoom;
        public int LocalPlayerId => PhotonNetwork.LocalPlayer != null ? PhotonNetwork.LocalPlayer.ActorNumber : 0;
        /// <summary>The host: run NetworkRoom.hostAuthority on whoever this is true for.</summary>
        public bool IsHost => PhotonNetwork.IsMasterClient;

        public event Action<PlayerSnapshot> SnapshotReceived;
        public event Action<int> PlayerLeft;

        public PhotonPunSession(string roomName, string appId = null)
        {
            this.roomName = roomName;
            if (!string.IsNullOrEmpty(appId))
                PhotonNetwork.PhotonServerSettings.AppSettings.AppIdRealtime = appId;
        }

        public void Join(string _)
        {
            PhotonNetwork.AddCallbackTarget(this);
            if (PhotonNetwork.IsConnected) OnConnectedToMaster();
            else PhotonNetwork.ConnectUsingSettings();
        }

        public void Leave()
        {
            if (PhotonNetwork.InRoom) PhotonNetwork.LeaveRoom();
            PhotonNetwork.RemoveCallbackTarget(this);
        }

        public void Publish(in PlayerSnapshot local)
        {
            if (!PhotonNetwork.InRoom) return;
            outBuffer.SetLength(0);
            using (var w = new BinaryWriter(outBuffer, Encoding.UTF8, true)) local.Write(w);
            PhotonNetwork.RaiseEvent(SnapshotEvent, outBuffer.ToArray(), toOthers, SendOptions.SendUnreliable);
        }

        public void OnEvent(EventData photonEvent)
        {
            if (photonEvent.Code != SnapshotEvent) return;
            using var r = new BinaryReader(new MemoryStream((byte[])photonEvent.CustomData));
            SnapshotReceived?.Invoke(PlayerSnapshot.Read(r));
        }

        public void OnConnectedToMaster() =>
            PhotonNetwork.JoinOrCreateRoom(roomName, new RoomOptions { MaxPlayers = 10 }, TypedLobby.Default);

        public void OnPlayerLeftRoom(Player other) => PlayerLeft?.Invoke(other.ActorNumber);

        // --- Callbacks the interfaces require but this adapter does not use ---
        public void OnConnected() { }
        public void OnDisconnected(DisconnectCause cause) { }
        public void OnRegionListReceived(RegionHandler regionHandler) { }
        public void OnCustomAuthenticationResponse(Dictionary<string, object> data) { }
        public void OnCustomAuthenticationFailed(string debugMessage) { }
        public void OnFriendListUpdate(List<FriendInfo> friendList) { }
        public void OnCreatedRoom() { }
        public void OnCreateRoomFailed(short returnCode, string message) { }
        public void OnJoinedRoom() { }
        public void OnJoinRoomFailed(short returnCode, string message) { }
        public void OnJoinRandomFailed(short returnCode, string message) { }
        public void OnLeftRoom() { }
        public void OnPlayerEnteredRoom(Player newPlayer) { }
        public void OnRoomPropertiesUpdate(Hashtable propertiesThatChanged) { }
        public void OnPlayerPropertiesUpdate(Player targetPlayer, Hashtable changedProps) { }
        public void OnMasterClientSwitched(Player newMasterClient) { }
    }
}
#endif

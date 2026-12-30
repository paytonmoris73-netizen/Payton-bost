// Drops a Photon PUN2 session into a NetworkRoom and relays role changes reliably.
// Inert until you import PUN2 and define PHOTON_PUN2 (see docs/NETWORKING.md).
// Written against the PUN2 API; verify in Unity on two headsets.
#if PHOTON_PUN2
using ExitGames.Client.Photon;
using Photon.Pun;
using Photon.Realtime;
using ProjectWild.Core;
using UnityEngine;

namespace ProjectWild.Net
{
    /// <summary>
    /// Put this on the same object as a NetworkRoom. On start it connects to Photon, joins the
    /// room and binds the session; the host (MasterClient) runs the rules, and each role change
    /// is sent reliably to the affected player so no one is stuck as the wrong role.
    /// </summary>
    [RequireComponent(typeof(NetworkRoom))]
    public class PhotonConnector : MonoBehaviour, IOnEventCallback
    {
        [Tooltip("Your Photon App Id (dashboard.photonengine.com). Leave blank to use PhotonServerSettings.")]
        public string appId = "";
        public string roomName = "projectwild";

        const byte RoleEvent = 43;
        NetworkRoom room;
        PhotonPunSession session;

        void Awake() => room = GetComponent<NetworkRoom>();

        void OnEnable()
        {
            session = new PhotonPunSession(roomName, string.IsNullOrEmpty(appId) ? null : appId);
            room.Bind(session);
            room.RoleChanged += SendRole;
            PhotonNetwork.AddCallbackTarget(this);
            session.Join(roomName);
        }

        void OnDisable()
        {
            room.RoleChanged -= SendRole;
            PhotonNetwork.RemoveCallbackTarget(this);
            if (session != null) session.Leave();
        }

        void Update()
        {
            // The host is whoever owns the room; keep the rules on exactly one machine.
            room.hostAuthority = PhotonNetwork.IsMasterClient;
        }

        // Host -> the affected player: "you are now this role." Reliable, never dropped.
        void SendRole(int playerId, PlayerRole role)
        {
            PhotonNetwork.RaiseEvent(RoleEvent, new byte[] { (byte)role },
                new RaiseEventOptions { TargetActors = new[] { playerId } }, SendOptions.SendReliable);
        }

        public void OnEvent(EventData e)
        {
            if (e.Code != RoleEvent) return;
            room.SetLocalRole((PlayerRole)((byte[])e.CustomData)[0]);
        }
    }
}
#endif

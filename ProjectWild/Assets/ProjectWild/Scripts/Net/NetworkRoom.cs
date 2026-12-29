using System;
using System.Collections.Generic;
using ProjectWild.Core;
using ProjectWild.Creatures;
using ProjectWild.Player;
using UnityEngine;

namespace ProjectWild.Net
{
    /// <summary>
    /// The multiplayer game layer. It is transport independent: a real networking adapter
    /// (Photon, Unity Relay) calls Bind() with its INetworkSession, and from then on this
    /// room publishes the local player, spawns and plays back everyone else, and - on the
    /// host - runs the authoritative tag/infection rules. With no session it does nothing,
    /// so single-player scenes keep working untouched. See docs/NETWORKING.md.
    /// </summary>
    public class NetworkRoom : MonoBehaviour
    {
        [Tooltip("The local player whose head and hands are sent to everyone else.")]
        public VRPlayerController localPlayer;
        [Tooltip("Optional: the local mic, so your goofy face travels with you.")]
        public VoiceLevel voice;
        [Tooltip("The four WILDS, indexed by creature id, so remote avatars match.")]
        public CreatureDefinition[] creatures;
        [Tooltip("Snapshots per second sent to the room. 20 is plenty for this motion.")]
        public float sendRate = 20f;
        [Tooltip("True on the one machine that owns the match (the host / 1 server).")]
        public bool hostAuthority;

        /// <summary>The transport, set by an adapter. Null until someone joins a room.</summary>
        public INetworkSession Session { get; private set; }

        /// <summary>Raised on the host when the rules reassign a role, for the transport to relay reliably.</summary>
        public event Action<int, PlayerRole> RoleChanged;

        public MatchRules Rules { get; } = new MatchRules();
        public PlayerRole LocalRole { get; private set; } = PlayerRole.Runner;

        readonly Dictionary<int, RemoteAvatar> avatars = new Dictionary<int, RemoteAvatar>();
        readonly Dictionary<int, PlayerSnapshot> latest = new Dictionary<int, PlayerSnapshot>();
        readonly List<int> scratch = new List<int>();
        float sendTimer, matchTimer;

        /// <summary>An adapter calls this once it has joined a room.</summary>
        public void Bind(INetworkSession session)
        {
            Unbind();
            Session = session;
            if (session == null) return;
            session.SnapshotReceived += OnSnapshot;
            session.PlayerLeft += OnPlayerLeft;
            if (hostAuthority) Rules.AddPlayer(session.LocalPlayerId);
        }

        public void Unbind()
        {
            if (Session == null) return;
            Session.SnapshotReceived -= OnSnapshot;
            Session.PlayerLeft -= OnPlayerLeft;
            Session = null;
        }

        void OnDisable() => Unbind();

        /// <summary>The host (or a relayed host message) sets this player's role; local publishing carries it.</summary>
        public void SetLocalRole(PlayerRole role) => LocalRole = role;

        void Update()
        {
            if (Session == null || !Session.InRoom || localPlayer == null) return;

            sendTimer -= Time.deltaTime;
            if (sendTimer <= 0f)
            {
                sendTimer = 1f / Mathf.Max(1f, sendRate);
                PublishLocal();
            }

            if (hostAuthority)
            {
                Rules.Tick(Time.deltaTime);
                matchTimer -= Time.deltaTime;
                if (matchTimer <= 0f) { matchTimer = 0.05f; DetectTags(); }
                if (Rules.RoleOf(Session.LocalPlayerId) != LocalRole)
                    SetLocalRole(Rules.RoleOf(Session.LocalPlayerId));
            }
        }

        void PublishLocal()
        {
            byte loud = (byte)Mathf.Clamp(Mathf.RoundToInt((voice != null ? voice.Loudness : 0f) * 255f), 0, 255);
            var s = new PlayerSnapshot
            {
                playerId = Session.LocalPlayerId,
                time = Time.time,
                head = localPlayer.HeadWorld,
                headRotation = localPlayer.HeadRotationWorld,
                leftHand = localPlayer.LeftHandWorld,
                leftRotation = localPlayer.LeftHandRotationWorld,
                rightHand = localPlayer.RightHandWorld,
                rightRotation = localPlayer.RightHandRotationWorld,
                creature = localPlayer.CreatureId,
                role = LocalRole,
                voice = loud,
            };
            latest[s.playerId] = s;
            Session.Publish(s);
        }

        void OnSnapshot(PlayerSnapshot s)
        {
            if (s.playerId == Session.LocalPlayerId) return; // never puppet ourselves
            latest[s.playerId] = s;
            if (!avatars.TryGetValue(s.playerId, out var avatar))
            {
                avatar = Spawn(s.playerId, s.creature);
                if (hostAuthority) Rules.AddPlayer(s.playerId);
            }
            avatar.SetRole(s.role);
            avatar.Push(s);
        }

        void OnPlayerLeft(int playerId)
        {
            if (avatars.TryGetValue(playerId, out var avatar) && avatar != null)
                Destroy(avatar.gameObject);
            avatars.Remove(playerId);
            latest.Remove(playerId);
            if (hostAuthority) Rules.RemovePlayer(playerId);
        }

        RemoteAvatar Spawn(int playerId, byte creatureId)
        {
            var go = new GameObject("Remote_" + playerId);
            go.transform.SetParent(transform, false);
            var wild = go.AddComponent<WildCreature>();
            var def = creatures != null && creatureId < creatures.Length ? creatures[creatureId] : null;
            if (def != null) wild.Apply(def);
            var avatar = go.AddComponent<RemoteAvatar>();
            avatars[playerId] = avatar;
            return avatar;
        }

        /// <summary>Host only: a tagger's hand reaching a runner transfers the role, deterministically.</summary>
        void DetectTags()
        {
            if (Rules.Phase != MatchPhase.Playing) return;
            scratch.Clear();
            foreach (var id in latest.Keys) scratch.Add(id);
            for (int a = 0; a < scratch.Count; a++)
            {
                int taggerId = scratch[a];
                if (Rules.RoleOf(taggerId) != PlayerRole.Tagger) continue;
                if (!latest.TryGetValue(taggerId, out var tagger)) continue;
                for (int b = 0; b < scratch.Count; b++)
                {
                    int targetId = scratch[b];
                    if (targetId == taggerId || Rules.RoleOf(targetId) != PlayerRole.Runner) continue;
                    if (!latest.TryGetValue(targetId, out var target)) continue;
                    if (!TagDetection.InReach(tagger, target, TagDetection.Reach)) continue;
                    if (Rules.TryTag(taggerId, targetId))
                    {
                        RoleChanged?.Invoke(targetId, Rules.RoleOf(targetId));
                        RoleChanged?.Invoke(taggerId, Rules.RoleOf(taggerId));
                        if (avatars.TryGetValue(targetId, out var ta)) ta.SetRole(Rules.RoleOf(targetId));
                        if (avatars.TryGetValue(taggerId, out var ga)) ga.SetRole(Rules.RoleOf(taggerId));
                    }
                }
            }
        }
    }
}

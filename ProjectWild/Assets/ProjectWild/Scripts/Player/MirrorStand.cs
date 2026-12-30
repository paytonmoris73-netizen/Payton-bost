using ProjectWild.Core;
using ProjectWild.Creatures;
using ProjectWild.Game;
using ProjectWild.Net;
using UnityEngine;

namespace ProjectWild.Player
{
    /// <summary>
    /// A mirror you can stand in front of: your chosen WILD copies your head, hands and voice,
    /// flipped left-for-right like a real reflection, so you finally see yourself - your body,
    /// your face, and every goofy expression as you talk. It reuses the same smooth remote-avatar
    /// playback other players see of you, and rebuilds when you pick a different WILD.
    /// </summary>
    public class MirrorStand : MonoBehaviour
    {
        public VRPlayerController player;
        public VoiceLevel voice;
        public GameManager session;
        public CreatureDefinition[] creatures;
        [Tooltip("The mirror plane. Its forward axis is the reflecting normal (points at the player).")]
        public Transform surface;

        WildCreature creature;
        RemoteAvatar avatar;
        int shown = -1;
        float clock;

        void LateUpdate()
        {
            if (player == null || creatures == null || creatures.Length == 0) return;
            int idx = session != null ? Mathf.Clamp(session.Local.creature, 0, creatures.Length - 1) : player.CreatureId;
            if (creature == null || idx != shown) Rebuild(idx);

            clock += Time.deltaTime;
            Vector3 o = surface != null ? surface.position : transform.position;
            Vector3 n = surface != null ? surface.forward : Vector3.forward;

            var s = new PlayerSnapshot
            {
                playerId = 0,
                time = clock,
                head = Reflect(player.HeadWorld, o, n),
                headRotation = MirrorRot(player.HeadRotationWorld, n),
                // A mirror swaps your hands: your right is the reflection's left.
                leftHand = Reflect(player.RightHandWorld, o, n),
                leftRotation = MirrorRot(player.RightHandRotationWorld, n),
                rightHand = Reflect(player.LeftHandWorld, o, n),
                rightRotation = MirrorRot(player.LeftHandRotationWorld, n),
                creature = (byte)idx,
                voice = (byte)Mathf.Clamp(Mathf.RoundToInt((voice != null ? voice.Loudness : 0f) * 255f), 0, 255),
            };
            avatar.Push(s);
        }

        void Rebuild(int idx)
        {
            if (creature != null) Destroy(creature.gameObject);
            var go = new GameObject("MirrorYou");
            go.transform.SetParent(transform, false);
            creature = go.AddComponent<WildCreature>();
            creature.Apply(creatures[idx]);
            avatar = go.AddComponent<RemoteAvatar>();
            avatar.interpolationDelay = 0.04f;   // a reflection should feel immediate
            shown = idx;
        }

        static Vector3 Reflect(Vector3 p, Vector3 o, Vector3 n)
        {
            n = n.normalized;
            return p - 2f * Vector3.Dot(p - o, n) * n;
        }

        static Quaternion MirrorRot(Quaternion q, Vector3 n)
        {
            n = n.normalized;
            Vector3 f = Vector3.Reflect(q * Vector3.forward, n);
            Vector3 u = Vector3.Reflect(q * Vector3.up, n);
            return f.sqrMagnitude < 1e-5f ? q : Quaternion.LookRotation(f, u);
        }
    }
}

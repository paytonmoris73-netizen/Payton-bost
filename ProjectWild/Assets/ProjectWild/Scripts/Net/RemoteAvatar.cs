using ProjectWild.Core;
using ProjectWild.Creatures;
using UnityEngine;

namespace ProjectWild.Net
{
    /// <summary>Plays back another player's snapshots, slightly in the past, for smooth motion.</summary>
    [RequireComponent(typeof(WildCreature))]
    public class RemoteAvatar : MonoBehaviour
    {
        public float interpolationDelay = 0.1f;

        readonly PlayerSnapshot[] buffer = new PlayerSnapshot[32];
        int count, newest = -1;
        float playback;
        WildCreature creature;
        bool placed;

        void Awake() => creature = GetComponent<WildCreature>();

        public void Push(in PlayerSnapshot s)
        {
            if (count > 0 && s.time <= buffer[newest].time) return; // late or duplicate
            newest = (newest + 1) % buffer.Length;
            buffer[newest] = s;
            if (count < buffer.Length) count++;
            if (count == 1) playback = s.time - interpolationDelay;
        }

        void Update()
        {
            if (count == 0) return;
            playback += Time.deltaTime;
            float latest = buffer[newest].time;
            // Stay near the ideal delay even if clocks drift.
            playback = Mathf.Clamp(playback, latest - interpolationDelay * 3f, latest);

            PlayerSnapshot to = buffer[newest], from = to;
            for (int i = 0; i < count; i++)
            {
                from = buffer[(newest - i + buffer.Length) % buffer.Length];
                if (from.time <= playback) break;
                to = from;
            }
            float t = to.time > from.time ? Mathf.Clamp01((playback - from.time) / (to.time - from.time)) : 1f;

            var look = creature.Appearance;
            if (look == null || look.Head == null) return;
            Vector3 head = Vector3.Lerp(from.head, to.head, t);
            Quaternion headRotation = Quaternion.Slerp(from.headRotation, to.headRotation, t);
            // On the very first placement, teleport directly; afterwards, the buffer handles smoothing.
            if (!placed)
            {
                transform.position = head - look.Head.localPosition;
                placed = true;
            }
            else
            {
                Vector3 offset = head - look.Head.position;
                // Clamp so a late/stale snapshot can't fling the avatar across the map.
                if (offset.sqrMagnitude > 25f) offset = offset.normalized * 5f;
                transform.position += offset;
            }
            transform.rotation = Quaternion.Euler(0f, headRotation.eulerAngles.y, 0f);
            look.Head.rotation = headRotation;
            look.LeftHand.SetPositionAndRotation(Vector3.Lerp(from.leftHand, to.leftHand, t),
                Quaternion.Slerp(from.leftRotation, to.leftRotation, t));
            look.RightHand.SetPositionAndRotation(Vector3.Lerp(from.rightHand, to.rightHand, t),
                Quaternion.Slerp(from.rightRotation, to.rightRotation, t));

            if (creature.Animation != null)
                creature.Animation.Loudness = Mathf.Lerp(from.voice, to.voice, t) / 255f;
        }

        public PlayerRole Role { get; private set; }
        public void SetRole(PlayerRole role) => Role = role;
    }
}

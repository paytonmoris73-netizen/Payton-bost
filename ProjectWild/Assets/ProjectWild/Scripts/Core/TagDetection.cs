using UnityEngine;

namespace ProjectWild.Core
{
    /// <summary>
    /// Pure geometry for "did a tagger touch a runner?". The host calls this against the
    /// latest snapshots; it never touches Unity, so it is unit tested like the rest of Core.
    /// </summary>
    public static class TagDetection
    {
        /// <summary>A hand this close to the target's head or chest counts as a tag (metres).</summary>
        public const float Reach = 0.45f;

        /// <summary>True if either of the tagger's hands reaches the target's head or chest.</summary>
        public static bool InReach(in PlayerSnapshot tagger, in PlayerSnapshot target, float reach)
        {
            // Chest sits a little below the head; reaching either one tags.
            Vector3 chest = new Vector3(target.head.x, target.head.y - 0.45f, target.head.z);
            return Near(tagger.leftHand, target.head, reach)
                || Near(tagger.rightHand, target.head, reach)
                || Near(tagger.leftHand, chest, reach)
                || Near(tagger.rightHand, chest, reach);
        }

        static bool Near(Vector3 a, Vector3 b, float r)
        {
            float dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
            return dx * dx + dy * dy + dz * dz <= r * r;
        }
    }
}
